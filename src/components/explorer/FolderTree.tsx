import React, { useMemo } from "react";
import {
  CheckedState,
  checkboxesFeature,
  expandAllFeature,
  hotkeysCoreFeature,
  selectionFeature,
  syncDataLoaderFeature,
} from "@headless-tree/core";
import { useTree } from "@headless-tree/react";
import {
  ChevronDown,
  ChevronRight,
  Cloud,
  Folder,
  FolderOpen,
  Lock,
  Pin,
  PinOff,
} from "lucide-react";
import { CloudRemote, FolderNode } from "../../lib/ipc";
import { FileFilterMode, formatBytes, useStrataStore } from "../../stores/useStrataStore";
import { Badge } from "../ui/Badge";
import { CheckboxControl } from "../ui/CheckboxControl";

interface FolderTreeProps {
  remote: CloudRemote;
  searchQuery: string;
  filter: FileFilterMode;
}

interface TreeRecord {
  id: string;
  name: string;
  node: FolderNode | null;
  childIds: string[];
}

const ROOT_ID = "__strata_root__";

function matchesFilter(node: FolderNode, query: string, filter: FileFilterMode): boolean {
  const q = query.trim().toLowerCase();
  const selfMatchesQuery =
    !q || node.name.toLowerCase().includes(q) || node.path.toLowerCase().includes(q);
  const selfMatchesFilter =
    filter === "all" ||
    (filter === "pinned" && node.pinnedOffline) ||
    (filter === "encrypted" && node.encrypted) ||
    (filter === "conflict" && node.syncState === "conflict");
  if (selfMatchesQuery && selfMatchesFilter) return true;
  if (node.children) {
    return node.children.some((c) => matchesFilter(c, query, filter));
  }
  return false;
}

function buildRecordMap(
  nodes: FolderNode[],
  query: string,
  filter: FileFilterMode,
): { map: Record<string, TreeRecord>; checkedIds: string[]; expandedIds: string[] } {
  const map: Record<string, TreeRecord> = {
    [ROOT_ID]: { id: ROOT_ID, name: "root", node: null, childIds: [] },
  };
  const checkedIds: string[] = [];
  const expandedIds: string[] = [];

  const visit = (node: FolderNode, parentId: string) => {
    if (!matchesFilter(node, query, filter)) return;
    map[parentId].childIds.push(node.id);
    map[node.id] = { id: node.id, name: node.name, node, childIds: [] };
    if (node.selectedForSync) checkedIds.push(node.id);
    if (node.children && node.children.length > 0) {
      expandedIds.push(node.id);
      for (const child of node.children) {
        visit(child, node.id);
      }
    }
  };

  for (const n of nodes) {
    visit(n, ROOT_ID);
  }
  return { map, checkedIds, expandedIds };
}

function renderStatusBadge(node: FolderNode) {
  if (node.syncState === "conflict") {
    return <Badge tone="danger">CONFLICT</Badge>;
  }
  if (node.syncState === "syncing") {
    return <Badge tone="warning">SYNCING</Badge>;
  }
  if (node.pinnedOffline) {
    return <Badge tone="success">PINNED</Badge>;
  }
  return <Badge tone="info">STREAM</Badge>;
}

export function FolderTree({ remote, searchQuery, filter }: FolderTreeProps) {
  const selectedFolderId = useStrataStore((s) => s.selectedFolderId);
  const selectFolder = useStrataStore((s) => s.selectFolder);
  const toggleFolderSync = useStrataStore((s) => s.toggleFolderSync);
  const toggleFolderPin = useStrataStore((s) => s.toggleFolderPin);

  const { map, checkedIds, expandedIds } = useMemo(
    () => buildRecordMap(remote.rootFolders, searchQuery, filter),
    [remote.rootFolders, searchQuery, filter],
  );

  const tree = useTree<TreeRecord>({
    rootItemId: ROOT_ID,
    getItemName: (item) => item.getItemData().name,
    isItemFolder: (item) => item.getItemData().childIds.length > 0,
    canCheckFolders: true,
    propagateCheckedState: true,
    dataLoader: {
      getItem: (itemId) =>
        map[itemId] ?? { id: itemId, name: itemId, node: null, childIds: [] },
      getChildren: (itemId) => map[itemId]?.childIds ?? [],
    },
    initialState: {
      expandedItems: expandedIds,
      selectedItems: selectedFolderId ? [selectedFolderId] : [],
      checkedItems: checkedIds,
    },
    hotkeys: {
      customTogglePin: {
        hotkey: "KeyP",
        handler: (_e, instance) => {
          const focused = instance.getFocusedItem();
          if (focused && focused.getId() !== ROOT_ID) {
            toggleFolderPin(remote.id, focused.getId(), true);
          }
        },
      },
      customToggleSync: {
        hotkey: "Space",
        preventDefault: true,
        handler: (_e, instance) => {
          const focused = instance.getFocusedItem();
          if (focused && focused.getId() !== ROOT_ID) {
            toggleFolderSync(remote.id, focused.getId());
          }
        },
      },
    },
    features: [
      syncDataLoaderFeature,
      selectionFeature,
      checkboxesFeature,
      hotkeysCoreFeature,
      expandAllFeature,
    ],
  });

  const visibleItems = tree.getItems();

  if (map[ROOT_ID].childIds.length === 0) {
    return null;
  }

  return (
    <div className="w-full overflow-x-hidden rounded-panel border border-hairline bg-surface">
      {/* Sticky column header */}
      <div className="sticky top-0 z-10 flex h-8 items-center border-b border-hairline bg-surface px-2.5 text-[11px] font-medium uppercase tracking-[0.04em] text-ink-muted select-none">
        <span className="min-w-0 flex-1 pl-6">Name</span>
        <span className="hidden w-28 shrink-0 text-left sm:inline">State</span>
        <span className="w-24 shrink-0 text-right">Size</span>
        <span className="w-9 shrink-0 text-right">Pin</span>
      </div>

      <div
        {...tree.getContainerProps(`${remote.name} folder tree`)}
        role="tree"
        className="divide-y divide-hairline/60"
      >
        {visibleItems.map((item) => {
          const data = item.getItemData();
          const node = data.node;
          if (!node) return null;

          const meta = item.getItemMeta();
          const depth = Math.max(0, meta.level - 1);
          const isFolder = item.isFolder();
          const isExpanded = item.isExpanded();
          const isSelected = selectedFolderId === node.id;
          const rawChecked = item.getCheckedState();
          const childHasDiff =
            node.children &&
            node.children.some((c) => c.selectedForSync !== node.selectedForSync);
          const isIndeterminate =
            rawChecked === CheckedState.Indeterminate || Boolean(childHasDiff);
          const isChecked = node.selectedForSync && !isIndeterminate;

          const itemProps = item.getProps();

          return (
            <div
              key={node.id}
              {...itemProps}
              role="treeitem"
              aria-expanded={isFolder ? isExpanded : undefined}
              aria-selected={isSelected}
              aria-checked={isIndeterminate ? "mixed" : node.selectedForSync}
              onClick={(e: React.MouseEvent<HTMLDivElement>) => {
                if (typeof itemProps.onClick === "function") {
                  itemProps.onClick(e);
                }
                selectFolder(node.id);
              }}
              style={{ paddingLeft: `${10 + depth * 18}px` }}
              className={`group relative flex h-7 w-full items-center gap-2 pr-2.5 text-[12.5px] cursor-pointer transition-[background-color] duration-[var(--strata-dur-instant)] ease-[var(--strata-ease-out)] ${
                isSelected
                  ? "bg-accent-subtle text-ink-strong"
                  : "text-ink-default hover:bg-hover"
              }`}
            >
              {isSelected ? (
                <span
                  className="absolute inset-y-0 left-0 w-[2px] bg-accent-indicator"
                  aria-hidden="true"
                />
              ) : null}

              {/* Expand/collapse chevron */}
              <button
                type="button"
                tabIndex={-1}
                disabled={!isFolder}
                aria-label={isExpanded ? `Collapse ${node.name}` : `Expand ${node.name}`}
                onClick={(e) => {
                  e.stopPropagation();
                  if (!isFolder) return;
                  if (isExpanded) {
                    item.collapse();
                  } else {
                    item.expand();
                  }
                }}
                className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-xs text-ink-muted ${
                  isFolder ? "hover:bg-hover hover:text-ink-strong cursor-pointer" : "opacity-0"
                }`}
              >
                {isFolder ? (
                  isExpanded ? (
                    <ChevronDown className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                  )
                ) : null}
              </button>

              {/* Tri-state selective sync checkbox */}
              <CheckboxControl
                checked={isChecked}
                indeterminate={isIndeterminate}
                ariaLabel={`Sync ${node.name}`}
                onCheckedChange={() => toggleFolderSync(remote.id, node.id)}
              />

              {/* Folder icon */}
              {node.encrypted ? (
                <Lock className="h-4 w-4 shrink-0 text-accent-text" strokeWidth={1.5} aria-hidden="true" />
              ) : node.pinnedOffline ? (
                isExpanded && isFolder ? (
                  <FolderOpen className="h-4 w-4 shrink-0 text-ink-strong" strokeWidth={1.5} aria-hidden="true" />
                ) : (
                  <Folder className="h-4 w-4 shrink-0 text-ink-strong" strokeWidth={1.5} aria-hidden="true" />
                )
              ) : (
                <Cloud className="h-4 w-4 shrink-0 text-info" strokeWidth={1.5} aria-hidden="true" />
              )}

              {/* Truncated name + optional CRYPT badge */}
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <span
                  className={`min-w-0 truncate ${isFolder || isSelected ? "font-medium" : "font-normal"}`}
                  title={node.path}
                >
                  {node.name}
                </span>
                {node.encrypted ? <Badge tone="accent">CRYPT</Badge> : null}
              </div>

              {/* State badge */}
              <div className="hidden w-28 shrink-0 items-center sm:flex">
                {renderStatusBadge(node)}
              </div>

              {/* Size column */}
              <span className="w-24 shrink-0 text-right font-mono text-[12px] tabular-nums text-ink-muted">
                {formatBytes(node.sizeBytes)}
              </span>

              {/* Pin Offline toggle */}
              <button
                type="button"
                aria-label={
                  node.pinnedOffline
                    ? `Unpin ${node.name} from offline storage`
                    : `Pin ${node.name} for offline access`
                }
                title={node.pinnedOffline ? "Unpin offline (P)" : "Pin offline (P)"}
                onClick={(e) => {
                  e.stopPropagation();
                  toggleFolderPin(remote.id, node.id, true);
                }}
                className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-xs cursor-pointer transition-[background-color,color] duration-[var(--strata-dur-instant)] ${
                  node.pinnedOffline
                    ? "text-accent-text hover:bg-hover"
                    : "text-ink-muted hover:bg-hover hover:text-ink-strong"
                }`}
              >
                {node.pinnedOffline ? (
                  <Pin className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                ) : (
                  <PinOff className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
