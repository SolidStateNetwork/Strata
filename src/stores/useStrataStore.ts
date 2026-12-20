import { create } from "zustand";
import {
  ActivityLogEntry,
  AppRoute,
  CloudProvider,
  CloudRemote,
  ConflictItem,
  MirrorDirection,
  StorageMode,
  SystemCapabilities,
  TransferItem,
  VfsCacheMode,
} from "../lib/ipc";
import {
  applyMotionMode,
  applyThemeMode,
  MotionMode,
  readInitialMotionMode,
  readInitialThemeMode,
  ThemeMode,
} from "../lib/theme";
import { buildRouteUrl, parseAppLocation } from "../lib/routing";
import type { ToastMessage } from "../components/ui/ToastRegion";
import {
  DEFAULT_IGNORE_PATTERNS,
  INITIAL_ACTIVITY_LOGS,
  INITIAL_CONFLICTS,
  INITIAL_REMOTES,
  INITIAL_TRANSFERS,
} from "./seedData";
import {
  applyModeToFolders,
  clearConflictRecursive,
  findFolderRecursive,
  updateFolderRecursive,
} from "./treeHelpers";

export type FileFilterMode = "all" | "pinned" | "encrypted" | "conflict";

interface StrataState {
  activeRoute: AppRoute;
  previousRemoteId: string;
  activeActivityTab: "queue" | "logs" | "conflicts";
  fileFilter: FileFilterMode;
  remotes: CloudRemote[];
  selectedRemoteId: string;
  selectedFolderId: string | null;
  transfers: TransferItem[];
  activityLogs: ActivityLogEntry[];
  conflicts: ConflictItem[];
  bandwidthHistory: number[];
  transferHubExpanded: boolean;
  transfersPaused: boolean;
  conflictModalOpen: boolean;
  activeConflictId: string | null;
  commandPaletteOpen: boolean;
  inspectorSheetOpen: boolean;
  sidebarSheetOpen: boolean;
  layoutResetKey: number;
  searchQuery: string;
  themeMode: ThemeMode;
  motionMode: MotionMode;
  defaultIgnorePatterns: string[];
  vfsGlobalCachePath: string;
  vfsGlobalQuotaGb: number;
  toasts: ToastMessage[];
  capabilities: SystemCapabilities | null;

  navigate: (route: AppRoute, opts?: { remoteId?: string; tab?: "queue" | "logs" | "conflicts"; replace?: boolean }) => void;
  syncFromLocation: () => void;
  setActiveActivityTab: (tab: "queue" | "logs" | "conflicts") => void;
  setFileFilter: (filter: FileFilterMode) => void;
  selectRemote: (id: string) => void;
  selectFolder: (id: string | null) => void;
  setRemoteMode: (remoteId: string, mode: StorageMode) => void;
  setMirrorDirection: (remoteId: string, direction: MirrorDirection) => void;
  setSoftDeleteArchive: (remoteId: string, enabled: boolean) => void;
  setVfsCacheMode: (remoteId: string, mode: VfsCacheMode) => void;
  setVfsCacheLimitGb: (remoteId: string, limitGb: number) => void;
  toggleZeroKnowledge: (remoteId: string) => void;
  updateIgnorePatterns: (remoteId: string, patterns: string[]) => void;
  updateGlobalSettings: (params: { vfsGlobalCachePath: string; vfsGlobalQuotaGb: number; defaultIgnorePatterns: string[] }) => void;
  purgeVfsCache: (remoteId: string) => void;
  purgeAllVfsCache: () => void;
  disconnectRemote: (remoteId: string) => void;
  toggleFolderSync: (remoteId: string, folderId: string) => void;
  toggleFolderPin: (remoteId: string, folderId: string, withUndo?: boolean) => void;
  setTransferHubExpanded: (expanded: boolean) => void;
  toggleAllTransfersPaused: () => void;
  retryFailedTransfers: () => void;
  setCommandPaletteOpen: (open: boolean) => void;
  setInspectorSheetOpen: (open: boolean) => void;
  setSidebarSheetOpen: (open: boolean) => void;
  resetSplitLayout: () => void;
  setConflictModalOpen: (open: boolean, conflictId?: string | null) => void;
  setSearchQuery: (query: string) => void;
  setThemeMode: (mode: ThemeMode) => void;
  setMotionMode: (mode: MotionMode) => void;
  setCapabilities: (caps: SystemCapabilities) => void;
  pushToast: (toast: Omit<ToastMessage, "id">) => void;
  dismissToast: (id: string) => void;
  resolveConflict: (conflictId: string, resolution: "keep_local" | "keep_remote" | "keep_both") => void;
  addRemote: (params: { name: string; provider: CloudProvider; accountLabel: string; mode: StorageMode; zeroKnowledgeEncrypted: boolean }) => void;
}

function pushUrl(url: string, replace = false) {
  if (typeof window === "undefined") return;
  if (replace) {
    window.history.replaceState({}, "", url);
  } else if (window.location.pathname + window.location.search !== url) {
    window.history.pushState({}, "", url);
  }
}

function toFilterMode(val: string): FileFilterMode {
  return val === "pinned" || val === "encrypted" || val === "conflict" ? val : "all";
}

function toActivityTab(val: string): "queue" | "logs" | "conflicts" {
  return val === "logs" || val === "conflicts" ? val : "queue";
}

const initialParsed =
  typeof window !== "undefined"
    ? parseAppLocation(window.location.pathname, window.location.search, INITIAL_REMOTES[0].id)
    : { route: "files" as AppRoute, remoteId: INITIAL_REMOTES[0].id, query: "", filter: "all", tab: "queue" };

const initialRemote =
  INITIAL_REMOTES.find((r) => r.id === initialParsed.remoteId) ?? INITIAL_REMOTES[0];

export const useStrataStore = create<StrataState>((set, get) => ({
  activeRoute: initialParsed.route,
  previousRemoteId: initialRemote.id,
  activeActivityTab: toActivityTab(initialParsed.tab),
  fileFilter: toFilterMode(initialParsed.filter),
  remotes: INITIAL_REMOTES,
  selectedRemoteId: initialRemote.id,
  selectedFolderId: initialRemote.rootFolders[0]?.id ?? null,
  transfers: INITIAL_TRANSFERS,
  activityLogs: INITIAL_ACTIVITY_LOGS,
  conflicts: INITIAL_CONFLICTS,
  bandwidthHistory: [12, 18, 25, 42, 38, 54, 68, 62, 71, 69, 64, 70],
  transferHubExpanded: false,
  transfersPaused: false,
  conflictModalOpen: false,
  activeConflictId: INITIAL_CONFLICTS[0]?.id ?? null,
  commandPaletteOpen: false,
  inspectorSheetOpen: false,
  sidebarSheetOpen: false,
  layoutResetKey: 0,
  searchQuery: initialParsed.query,
  themeMode: readInitialThemeMode(),
  motionMode: readInitialMotionMode(),
  defaultIgnorePatterns: [...DEFAULT_IGNORE_PATTERNS],
  vfsGlobalCachePath: "~/.cache/strata/vfs",
  vfsGlobalQuotaGb: 50,
  toasts: [],
  capabilities: null,

  navigate: (route, opts) => {
    const state = get();
    const nextRemoteId = opts?.remoteId ?? state.selectedRemoteId;
    const nextTab = opts?.tab ?? state.activeActivityTab;
    const targetRemote = state.remotes.find((r) => r.id === nextRemoteId);
    const url = buildRouteUrl(route, {
      remoteId: nextRemoteId,
      query: state.searchQuery,
      filter: state.fileFilter,
      tab: nextTab,
      preserveSearch: typeof window !== "undefined" ? window.location.search : "",
    });
    pushUrl(url, opts?.replace);
    set({
      activeRoute: route,
      previousRemoteId: route === "files" ? nextRemoteId : state.selectedRemoteId,
      selectedRemoteId: nextRemoteId,
      selectedFolderId:
        opts?.remoteId && opts.remoteId !== state.selectedRemoteId
          ? targetRemote?.rootFolders[0]?.id ?? null
          : state.selectedFolderId,
      activeActivityTab: nextTab,
      sidebarSheetOpen: false,
    });
  },

  syncFromLocation: () => {
    if (typeof window === "undefined") return;
    const state = get();
    const parsed = parseAppLocation(window.location.pathname, window.location.search, state.selectedRemoteId);
    const validRemote = state.remotes.find((r) => r.id === parsed.remoteId) ?? state.remotes[0];
    set({
      activeRoute: parsed.route,
      selectedRemoteId: validRemote?.id ?? state.selectedRemoteId,
      searchQuery: parsed.query,
      fileFilter: toFilterMode(parsed.filter),
      activeActivityTab: toActivityTab(parsed.tab),
    });
  },

  setActiveActivityTab: (tab) => {
    pushUrl(buildRouteUrl("activity", { tab, preserveSearch: typeof window !== "undefined" ? window.location.search : "" }), true);
    set({ activeActivityTab: tab });
  },

  setFileFilter: (fileFilter) => {
    const state = get();
    pushUrl(
      buildRouteUrl("files", {
        remoteId: state.selectedRemoteId,
        query: state.searchQuery,
        filter: fileFilter,
        preserveSearch: typeof window !== "undefined" ? window.location.search : "",
      }),
      true,
    );
    set({ fileFilter });
  },

  selectRemote: (id) => get().navigate("files", { remoteId: id }),
  selectFolder: (id) => set({ selectedFolderId: id }),

  setRemoteMode: (remoteId, mode) =>
    set((state) => ({
      remotes: state.remotes.map((r) =>
        r.id === remoteId ? { ...r, mode, rootFolders: applyModeToFolders(r.rootFolders, mode) } : r,
      ),
    })),

  setMirrorDirection: (remoteId, mirrorDirection) =>
    set((state) => ({ remotes: state.remotes.map((r) => (r.id === remoteId ? { ...r, mirrorDirection } : r)) })),

  setSoftDeleteArchive: (remoteId, softDeleteArchive) =>
    set((state) => ({ remotes: state.remotes.map((r) => (r.id === remoteId ? { ...r, softDeleteArchive } : r)) })),

  setVfsCacheMode: (remoteId, vfsCacheMode) =>
    set((state) => ({ remotes: state.remotes.map((r) => (r.id === remoteId ? { ...r, vfsCacheMode } : r)) })),

  setVfsCacheLimitGb: (remoteId, vfsCacheLimitGb) =>
    set((state) => ({ remotes: state.remotes.map((r) => (r.id === remoteId ? { ...r, vfsCacheLimitGb } : r)) })),

  toggleZeroKnowledge: (remoteId) =>
    set((state) => ({
      remotes: state.remotes.map((r) =>
        r.id === remoteId ? { ...r, zeroKnowledgeEncrypted: !r.zeroKnowledgeEncrypted } : r,
      ),
    })),

  updateIgnorePatterns: (remoteId, ignorePatterns) =>
    set((state) => ({ remotes: state.remotes.map((r) => (r.id === remoteId ? { ...r, ignorePatterns } : r)) })),

  updateGlobalSettings: ({ vfsGlobalCachePath, vfsGlobalQuotaGb, defaultIgnorePatterns }) =>
    set({ vfsGlobalCachePath, vfsGlobalQuotaGb, defaultIgnorePatterns }),

  purgeVfsCache: (remoteId) =>
    set((state) => ({ remotes: state.remotes.map((r) => (r.id === remoteId ? { ...r, vfsCacheUsedGb: 0 } : r)) })),

  purgeAllVfsCache: () =>
    set((state) => ({ remotes: state.remotes.map((r) => ({ ...r, vfsCacheUsedGb: 0 })) })),

  disconnectRemote: (remoteId) =>
    set((state) => {
      const remaining = state.remotes.filter((r) => r.id !== remoteId);
      const nextRemote = remaining[0] ?? null;
      pushUrl(nextRemote ? buildRouteUrl("files", { remoteId: nextRemote.id }) : buildRouteUrl("onboarding"), true);
      return {
        remotes: remaining,
        selectedRemoteId: nextRemote?.id ?? "",
        selectedFolderId: nextRemote?.rootFolders[0]?.id ?? null,
        activeRoute: nextRemote ? "files" : "onboarding",
        transfers: state.transfers.filter((t) => t.remoteId !== remoteId),
        conflicts: state.conflicts.filter((c) => c.remoteId !== remoteId),
      };
    }),

  toggleFolderSync: (remoteId, folderId) =>
    set((state) => ({
      remotes: state.remotes.map((r) =>
        r.id === remoteId
          ? {
              ...r,
              rootFolders: updateFolderRecursive(r.rootFolders, folderId, (node) => ({
                ...node,
                selectedForSync: !node.selectedForSync,
              })),
            }
          : r,
      ),
    })),

  toggleFolderPin: (remoteId, folderId, withUndo = false) => {
    const state = get();
    const remote = state.remotes.find((r) => r.id === remoteId);
    const folder = remote ? findFolderRecursive(remote.rootFolders, folderId) : null;
    if (!folder) return;
    const wasPinned = folder.pinnedOffline;
    set((prev) => ({
      remotes: prev.remotes.map((r) =>
        r.id === remoteId
          ? {
              ...r,
              rootFolders: updateFolderRecursive(r.rootFolders, folderId, (node) => ({
                ...node,
                pinnedOffline: !wasPinned,
                syncState: !wasPinned ? "synced" : "streaming",
              })),
            }
          : r,
      ),
    }));
    if (withUndo) {
      get().pushToast({
        tone: "info",
        message: !wasPinned
          ? `Pinned ${folder.name} for offline access.`
          : `Unpinned ${folder.name} to cloud-only streaming.`,
        undoLabel: "Undo",
        onUndo: () => get().toggleFolderPin(remoteId, folderId, false),
      });
    }
  },

  setTransferHubExpanded: (transferHubExpanded) => set({ transferHubExpanded }),

  toggleAllTransfersPaused: () =>
    set((state) => {
      const nextPaused = !state.transfersPaused;
      return {
        transfersPaused: nextPaused,
        transfers: state.transfers.map((t) =>
          t.status === "active" && nextPaused
            ? { ...t, status: "paused" }
            : t.status === "paused" && !nextPaused
              ? { ...t, status: "active" }
              : t,
        ),
      };
    }),

  retryFailedTransfers: () =>
    set((state) => ({
      transfers: state.transfers.map((t) =>
        t.status === "failed" ? { ...t, status: "queued", speedBytesPerSec: null, etaSeconds: null } : t,
      ),
    })),

  setCommandPaletteOpen: (commandPaletteOpen) => set({ commandPaletteOpen }),
  setInspectorSheetOpen: (inspectorSheetOpen) => set({ inspectorSheetOpen }),
  setSidebarSheetOpen: (sidebarSheetOpen) => set({ sidebarSheetOpen }),
  resetSplitLayout: () => set((state) => ({ layoutResetKey: state.layoutResetKey + 1 })),

  setConflictModalOpen: (conflictModalOpen, conflictId) =>
    set((state) => ({
      conflictModalOpen,
      activeConflictId: conflictId ?? state.activeConflictId ?? state.conflicts[0]?.id ?? null,
    })),

  setSearchQuery: (searchQuery) => {
    const state = get();
    if (state.activeRoute === "files") {
      pushUrl(
        buildRouteUrl("files", {
          remoteId: state.selectedRemoteId,
          query: searchQuery,
          filter: state.fileFilter,
          preserveSearch: typeof window !== "undefined" ? window.location.search : "",
        }),
        true,
      );
    }
    set({ searchQuery });
  },

  setThemeMode: (themeMode) => {
    applyThemeMode(themeMode, true);
    set({ themeMode });
  },

  setMotionMode: (motionMode) => {
    applyMotionMode(motionMode, true);
    set({ motionMode });
  },

  setCapabilities: (capabilities) => set({ capabilities }),

  pushToast: (toast) =>
    set((state) => ({
      toasts: [
        ...state.toasts.slice(-3),
        { ...toast, id: `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` },
      ],
    })),

  dismissToast: (id) =>
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),

  resolveConflict: (conflictId, resolution) =>
    set((state) => ({
      conflicts: state.conflicts.filter((c) => c.id !== conflictId),
      conflictModalOpen: false,
      activeConflictId: null,
      remotes: state.remotes.map((r) => ({ ...r, rootFolders: clearConflictRecursive(r.rootFolders) })),
      activityLogs: [
        {
          id: `log-${Date.now()}`,
          timestampIso: new Date().toISOString().slice(0, 19).replace("T", " "),
          level: "info",
          remoteId: state.selectedRemoteId,
          message: `Resolved conflict ${conflictId} via ${resolution}`,
        },
        ...state.activityLogs,
      ],
    })),

  addRemote: ({ name, provider, accountLabel, mode, zeroKnowledgeEncrypted }) => {
    const id = `${provider}-${Date.now()}`;
    const isWin = typeof navigator !== "undefined" && navigator.platform.toLowerCase().includes("win");
    const slug = name.replace(/\s+/g, "");
    const newRemote: CloudRemote = {
      id,
      name,
      provider,
      accountLabel,
      mode,
      mountTarget: isWin ? "Z:\\" : `~/Cloud/${slug}`,
      localMirrorPath: isWin ? `C:\\Strata\\${slug}` : `~/Strata/${slug}`,
      mirrorDirection: "bidirectional",
      softDeleteArchive: true,
      vfsCacheMode: "full",
      vfsCacheLimitGb: 20,
      vfsCacheUsedGb: 0,
      zeroKnowledgeEncrypted,
      usedBytes: 12_000_000_000,
      totalBytes: 1_000_000_000_000,
      status: mode === "stream" ? "mounted" : "online",
      ignorePatterns: [...get().defaultIgnorePatterns],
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
    pushUrl(buildRouteUrl("files", { remoteId: id }), false);
    set((state) => ({
      remotes: [...state.remotes, newRemote],
      selectedRemoteId: id,
      previousRemoteId: id,
      selectedFolderId: newRemote.rootFolders[0].id,
      activeRoute: "files",
    }));
  },
}));

/**
 * Formats byte counts in binary IEC units (base 1024, 1 decimal place).
 * Returns ASCII hyphen "-" for null/unknown values per DESIGN.md Section 7.
 */
export function formatBytes(bytes: number | null | undefined): string {
  if (bytes === null || bytes === undefined || Number.isNaN(bytes)) return "-";
  if (bytes === 0) return "0 B";
  const units = ["B", "KiB", "MiB", "GiB", "TiB"];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const val = bytes / Math.pow(1024, idx);
  return idx === 0 ? `${Math.round(val)} B` : `${val.toFixed(1)} ${units[idx]}`;
}

export function formatEta(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined || seconds < 0) return "-";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}
