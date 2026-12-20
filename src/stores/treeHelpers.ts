import { FolderNode, StorageMode } from "../lib/ipc";

export function updateFolderRecursive(
  nodes: FolderNode[],
  targetId: string,
  updater: (node: FolderNode) => FolderNode,
): FolderNode[] {
  return nodes.map((node) => {
    if (node.id === targetId) return updater(node);
    if (node.children) {
      return {
        ...node,
        children: updateFolderRecursive(node.children, targetId, updater),
      };
    }
    return node;
  });
}

export function findFolderRecursive(
  nodes: FolderNode[],
  targetId: string,
): FolderNode | null {
  for (const node of nodes) {
    if (node.id === targetId) return node;
    if (node.children) {
      const found = findFolderRecursive(node.children, targetId);
      if (found) return found;
    }
  }
  return null;
}

export function applyModeToFolders(
  nodes: FolderNode[],
  mode: StorageMode,
): FolderNode[] {
  return nodes.map((f) => ({
    ...f,
    pinnedOffline:
      mode === "mirror" ? true : mode === "stream" ? false : f.pinnedOffline,
    syncState:
      mode === "stream"
        ? "streaming"
        : mode === "mirror"
          ? "synced"
          : f.pinnedOffline
            ? "synced"
            : "streaming",
    children: f.children ? applyModeToFolders(f.children, mode) : undefined,
  }));
}

export function clearConflictRecursive(nodes: FolderNode[]): FolderNode[] {
  return nodes.map((f) => ({
    ...f,
    syncState: f.syncState === "conflict" ? "synced" : f.syncState,
    children: f.children ? clearConflictRecursive(f.children) : undefined,
  }));
}
