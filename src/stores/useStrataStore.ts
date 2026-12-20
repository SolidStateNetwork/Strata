import { create } from "zustand";
import {
  CloudProvider,
  CloudRemote,
  ConflictItem,
  FolderNode,
  MirrorDirection,
  StorageMode,
  SystemCapabilities,
  TransferItem,
  VfsCacheMode,
} from "../lib/ipc";
import {
  INITIAL_CONFLICTS,
  INITIAL_REMOTES,
  INITIAL_TRANSFERS,
} from "./seedData";

interface StrataState {
  remotes: CloudRemote[];
  selectedRemoteId: string;
  selectedFolderId: string | null;
  transfers: TransferItem[];
  conflicts: ConflictItem[];
  bandwidthHistory: number[];
  transferHubExpanded: boolean;
  onboardingOpen: boolean;
  conflictModalOpen: boolean;
  searchQuery: string;
  capabilities: SystemCapabilities | null;

  selectRemote: (id: string) => void;
  selectFolder: (id: string | null) => void;
  setRemoteMode: (remoteId: string, mode: StorageMode) => void;
  setMirrorDirection: (remoteId: string, direction: MirrorDirection) => void;
  setSoftDeleteArchive: (remoteId: string, enabled: boolean) => void;
  setVfsCacheMode: (remoteId: string, mode: VfsCacheMode) => void;
  setVfsCacheLimitGb: (remoteId: string, limitGb: number) => void;
  toggleZeroKnowledge: (remoteId: string) => void;
  purgeVfsCache: (remoteId: string) => void;
  toggleFolderSync: (remoteId: string, folderId: string) => void;
  toggleFolderPin: (remoteId: string, folderId: string) => void;
  setTransferHubExpanded: (expanded: boolean) => void;
  setOnboardingOpen: (open: boolean) => void;
  setConflictModalOpen: (open: boolean) => void;
  setSearchQuery: (query: string) => void;
  setCapabilities: (caps: SystemCapabilities) => void;
  resolveConflict: (
    conflictId: string,
    resolution: "keep_local" | "keep_remote" | "keep_both",
  ) => void;
  addRemote: (params: {
    name: string;
    provider: CloudProvider;
    accountLabel: string;
    mode: StorageMode;
    zeroKnowledgeEncrypted: boolean;
  }) => void;
}

function updateFolderRecursive(
  nodes: FolderNode[],
  targetId: string,
  updater: (node: FolderNode) => FolderNode,
): FolderNode[] {
  return nodes.map((node) => {
    if (node.id === targetId) {
      return updater(node);
    }
    if (node.children) {
      return {
        ...node,
        children: updateFolderRecursive(node.children, targetId, updater),
      };
    }
    return node;
  });
}

export const useStrataStore = create<StrataState>((set) => ({
  remotes: INITIAL_REMOTES,
  selectedRemoteId: INITIAL_REMOTES[0].id,
  selectedFolderId: "f-projects",
  transfers: INITIAL_TRANSFERS,
  conflicts: INITIAL_CONFLICTS,
  bandwidthHistory: [12, 18, 25, 42, 38, 54, 68, 62, 71, 69, 64, 70],
  transferHubExpanded: false,
  onboardingOpen: false,
  conflictModalOpen: false,
  searchQuery: "",
  capabilities: null,

  selectRemote: (id) =>
    set((state) => {
      const remote = state.remotes.find((r) => r.id === id);
      return {
        selectedRemoteId: id,
        selectedFolderId: remote?.rootFolders[0]?.id ?? null,
      };
    }),

  selectFolder: (id) => set({ selectedFolderId: id }),

  setRemoteMode: (remoteId, mode) =>
    set((state) => ({
      remotes: state.remotes.map((r) =>
        r.id === remoteId
          ? {
              ...r,
              mode,
              rootFolders: r.rootFolders.map((f) => ({
                ...f,
                pinnedOffline:
                  mode === "mirror"
                    ? true
                    : mode === "stream"
                      ? false
                      : f.pinnedOffline,
                syncState:
                  mode === "stream"
                    ? "streaming"
                    : mode === "mirror"
                      ? "synced"
                      : f.pinnedOffline
                        ? "synced"
                        : "streaming",
              })),
            }
          : r,
      ),
    })),

  setMirrorDirection: (remoteId, mirrorDirection) =>
    set((state) => ({
      remotes: state.remotes.map((r) =>
        r.id === remoteId ? { ...r, mirrorDirection } : r,
      ),
    })),

  setSoftDeleteArchive: (remoteId, softDeleteArchive) =>
    set((state) => ({
      remotes: state.remotes.map((r) =>
        r.id === remoteId ? { ...r, softDeleteArchive } : r,
      ),
    })),

  setVfsCacheMode: (remoteId, vfsCacheMode) =>
    set((state) => ({
      remotes: state.remotes.map((r) =>
        r.id === remoteId ? { ...r, vfsCacheMode } : r,
      ),
    })),

  setVfsCacheLimitGb: (remoteId, vfsCacheLimitGb) =>
    set((state) => ({
      remotes: state.remotes.map((r) =>
        r.id === remoteId ? { ...r, vfsCacheLimitGb } : r,
      ),
    })),

  toggleZeroKnowledge: (remoteId) =>
    set((state) => ({
      remotes: state.remotes.map((r) =>
        r.id === remoteId
          ? { ...r, zeroKnowledgeEncrypted: !r.zeroKnowledgeEncrypted }
          : r,
      ),
    })),

  purgeVfsCache: (remoteId) =>
    set((state) => ({
      remotes: state.remotes.map((r) =>
        r.id === remoteId ? { ...r, vfsCacheUsedGb: 0 } : r,
      ),
    })),

  toggleFolderSync: (remoteId, folderId) =>
    set((state) => ({
      remotes: state.remotes.map((r) =>
        r.id === remoteId
          ? {
              ...r,
              rootFolders: updateFolderRecursive(
                r.rootFolders,
                folderId,
                (node) => ({
                  ...node,
                  selectedForSync: !node.selectedForSync,
                }),
              ),
            }
          : r,
      ),
    })),

  toggleFolderPin: (remoteId, folderId) =>
    set((state) => ({
      remotes: state.remotes.map((r) =>
        r.id === remoteId
          ? {
              ...r,
              rootFolders: updateFolderRecursive(
                r.rootFolders,
                folderId,
                (node) => {
                  const nextPinned = !node.pinnedOffline;
                  return {
                    ...node,
                    pinnedOffline: nextPinned,
                    syncState: nextPinned ? "synced" : "streaming",
                  };
                },
              ),
            }
          : r,
      ),
    })),

  setTransferHubExpanded: (transferHubExpanded) =>
    set({ transferHubExpanded }),

  setOnboardingOpen: (onboardingOpen) => set({ onboardingOpen }),

  setConflictModalOpen: (conflictModalOpen) => set({ conflictModalOpen }),

  setSearchQuery: (searchQuery) => set({ searchQuery }),

  setCapabilities: (capabilities) => set({ capabilities }),

  resolveConflict: (conflictId, _resolution) =>
    set((state) => ({
      conflicts: state.conflicts.filter((c) => c.id !== conflictId),
      remotes: state.remotes.map((r) => ({
        ...r,
        rootFolders: r.rootFolders.map((f) =>
          f.syncState === "conflict" ? { ...f, syncState: "synced" } : f,
        ),
      })),
    })),

  addRemote: ({ name, provider, accountLabel, mode, zeroKnowledgeEncrypted }) =>
    set((state) => {
      const id = `${provider}-${Date.now()}`;
      const newRemote: CloudRemote = {
        id,
        name,
        provider,
        accountLabel,
        mode,
        mountTarget: `~/Cloud/${name.replace(/\s+/g, "")}`,
        localMirrorPath: `~/Strata/${name.replace(/\s+/g, "")}`,
        mirrorDirection: "bidirectional",
        softDeleteArchive: true,
        vfsCacheMode: "full",
        vfsCacheLimitGb: 20,
        vfsCacheUsedGb: 0,
        zeroKnowledgeEncrypted,
        usedBytes: 12_000_000_000,
        totalBytes: 1_000_000_000_000,
        status: mode === "stream" ? "mounted" : "online",
        ignorePatterns: [".DS_Store", "Thumbs.db", "node_modules/"],
        rootFolders: [
          {
            id: `${id}-root-1`,
            name: "Documents",
            path: "/Documents",
            sizeBytes: 4_000_000_000,
            selectedForSync: true,
            pinnedOffline: mode !== "stream",
            encrypted: zeroKnowledgeEncrypted,
            syncState: mode === "stream" ? "streaming" : "synced",
          },
          {
            id: `${id}-root-2`,
            name: "Media_Archive",
            path: "/Media_Archive",
            sizeBytes: 8_000_000_000,
            selectedForSync: true,
            pinnedOffline: mode === "mirror",
            encrypted: zeroKnowledgeEncrypted,
            syncState: mode === "mirror" ? "synced" : "streaming",
          },
        ],
      };
      return {
        remotes: [...state.remotes, newRemote],
        selectedRemoteId: id,
        selectedFolderId: newRemote.rootFolders[0].id,
        onboardingOpen: false,
      };
    }),
}));

export function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const idx = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1000)),
    units.length - 1,
  );
  const val = bytes / Math.pow(1000, idx);
  return `${val >= 100 ? val.toFixed(0) : val.toFixed(1)} ${units[idx]}`;
}
