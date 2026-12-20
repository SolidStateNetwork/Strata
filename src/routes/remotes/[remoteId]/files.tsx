import { useMemo } from "react";
import { RefreshCw, Search, X } from "lucide-react";
import { CloudRemote } from "../../../lib/ipc";
import { FileFilterMode, useStrataStore } from "../../../stores/useStrataStore";
import { ModeSwitcher } from "../../../components/modes/ModeSwitcher";
import { FolderTree } from "../../../components/explorer/FolderTree";
import { PageHeader } from "../../../components/ux/PageHeader";
import { PageSection } from "../../../components/ux/PageSection";
import { DataStateBoundary } from "../../../components/ux/DataStateBoundary";
import { Badge } from "../../../components/ui/Badge";
import { Button } from "../../../components/ui/Button";

interface ExplorerFilesRouteProps {
  remote: CloudRemote | null;
}

const FILTER_OPTIONS: Array<{ value: FileFilterMode; label: string }> = [
  { value: "all", label: "All" },
  { value: "pinned", label: "Pinned" },
  { value: "encrypted", label: "Encrypted" },
  { value: "conflict", label: "Conflicts" },
];

export default function ExplorerFilesRoute({ remote }: ExplorerFilesRouteProps) {
  const searchQuery = useStrataStore((s) => s.searchQuery);
  const setSearchQuery = useStrataStore((s) => s.setSearchQuery);
  const fileFilter = useStrataStore((s) => s.fileFilter);
  const setFileFilter = useStrataStore((s) => s.setFileFilter);
  const setRemoteMode = useStrataStore((s) => s.setRemoteMode);
  const navigate = useStrataStore((s) => s.navigate);
  const pushToast = useStrataStore((s) => s.pushToast);

  const visibleMatchCount = useMemo(() => {
    if (!remote) return 0;
    const q = searchQuery.trim().toLowerCase();
    const check = (nodes: CloudRemote["rootFolders"]): number =>
      nodes.reduce((acc, node) => {
        const matchQ =
          !q ||
          node.name.toLowerCase().includes(q) ||
          node.path.toLowerCase().includes(q);
        const matchF =
          fileFilter === "all" ||
          (fileFilter === "pinned" && node.pinnedOffline) ||
          (fileFilter === "encrypted" && node.encrypted) ||
          (fileFilter === "conflict" && node.syncState === "conflict");
        const childCount = node.children ? check(node.children) : 0;
        return acc + (matchQ && matchF ? 1 : 0) + childCount;
      }, 0);
    return check(remote.rootFolders);
  }, [remote, searchQuery, fileFilter]);

  const status = !remote
    ? "empty"
    : visibleMatchCount === 0
      ? "empty"
      : "populated";

  return (
    <div className="flex min-h-full flex-col">
      <PageHeader
        title={remote ? remote.name : "No Remote Connected"}
        badge={
          remote ? (
            <Badge tone={remote.zeroKnowledgeEncrypted ? "accent" : "neutral"}>
              {remote.zeroKnowledgeEncrypted ? "CRYPT" : remote.provider.toUpperCase()}
            </Badge>
          ) : undefined
        }
        actions={
          remote ? (
            <>
              <ModeSwitcher
                mode={remote.mode}
                mountTarget={remote.mountTarget}
                localMirrorPath={remote.localMirrorPath}
                onModeChange={(nextMode) => {
                  setRemoteMode(remote.id, nextMode);
                  pushToast({
                    tone: "info",
                    message: `Switched ${remote.name} to ${nextMode} mode.`,
                  });
                }}
              />
              <Button
                variant="primary"
                onClick={() =>
                  pushToast({
                    tone: "success",
                    message: `Triggered sync check for ${remote.name}.`,
                  })
                }
              >
                <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                <span>Sync Now</span>
              </Button>
            </>
          ) : (
            <Button variant="primary" onClick={() => navigate("onboarding")}>
              Add Remote
            </Button>
          )
        }
      />

      {remote ? (
        <PageSection maxWidth="none" className="py-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="relative flex min-w-[200px] max-w-[340px] flex-1 items-center">
              <Search
                className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-ink-muted"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setSearchQuery("");
                }}
                placeholder="Filter folders and paths..."
                aria-label="Filter folders and paths"
                className="h-8 w-full rounded-control border border-border-strong bg-recessed pl-8 pr-8 text-[12.5px] text-ink-strong placeholder:text-ink-muted"
              />
              {searchQuery ? (
                <button
                  type="button"
                  aria-label="Clear search query"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2 inline-flex h-5 w-5 items-center justify-center rounded-xs text-ink-muted hover:bg-hover hover:text-ink-strong cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                </button>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Filter folder state">
              {FILTER_OPTIONS.map((opt) => {
                const active = fileFilter === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setFileFilter(opt.value)}
                    className={`h-7 rounded-control border px-2.5 text-[12px] font-medium cursor-pointer transition-[background-color,border-color,color] duration-[var(--strata-dur-instant)] ${
                      active
                        ? "border-border-strong bg-accent-subtle text-accent-text"
                        : "border-hairline bg-surface text-ink-muted hover:bg-hover hover:text-ink-strong"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </PageSection>
      ) : null}

      <PageSection maxWidth="none" borderBottom={false} className="flex-1">
        <DataStateBoundary
          status={status}
          emptyTitle={
            !remote
              ? "No cloud remotes connected. Add a provider to mount or mirror files."
              : "No folders match the active filter."
          }
          emptyActionLabel={!remote ? "Add Remote" : "Clear Filters"}
          onEmptyAction={() => {
            if (!remote) {
              navigate("onboarding");
            } else {
              setSearchQuery("");
              setFileFilter("all");
            }
          }}
          onRetry={() => {
            if (remote) {
              pushToast({ tone: "info", message: `Refreshed ${remote.name}.` });
            }
          }}
        >
          {remote ? (
            <FolderTree
              remote={remote}
              searchQuery={searchQuery}
              filter={fileFilter}
            />
          ) : null}
        </DataStateBoundary>
      </PageSection>
    </div>
  );
}
