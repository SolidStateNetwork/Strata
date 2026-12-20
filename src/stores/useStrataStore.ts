import { create } from "zustand";
import { AppRoute } from "../lib/ipc";
import {
  applyMotionMode,
  applyThemeMode,
  readInitialMotionMode,
  readInitialThemeMode,
} from "../lib/theme";
import { buildRouteUrl, parseAppLocation } from "../lib/routing";
import {
  DEFAULT_IGNORE_PATTERNS,
  INITIAL_ACTIVITY_LOGS,
  INITIAL_CONFLICTS,
  INITIAL_REMOTES,
  INITIAL_TRANSFERS,
} from "./seedData";
import {
  applyEngineTelemetryToState,
  applyPauseToTransfers,
  buildConflictLogEntry,
  buildNewRemote,
  clearConflictsInRemotes,
  FileFilterMode,
  findRemoteFolder,
  formatBytes,
  formatEta,
  mapRemoteById,
  pushUrl,
  requeueFailedTransfers,
  setFolderPinnedInRemotes,
  setRemoteModeInList,
  StrataState,
  toActivityTab,
  toFilterMode,
  toggleFolderSyncInRemotes,
} from "./remoteMutations";

export type { FileFilterMode };
export { formatBytes, formatEta };

const currentSearch = () => (typeof window !== "undefined" ? window.location.search : "");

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
  engineStatus: null,

  navigate: (route, opts) => {
    const state = get();
    const nextRemoteId = opts?.remoteId ?? state.selectedRemoteId;
    const nextTab = opts?.tab ?? state.activeActivityTab;
    const targetRemote = state.remotes.find((r) => r.id === nextRemoteId);
    pushUrl(
      buildRouteUrl(route, {
        remoteId: nextRemoteId,
        query: state.searchQuery,
        filter: state.fileFilter,
        tab: nextTab,
        preserveSearch: currentSearch(),
      }),
      opts?.replace,
    );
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
    pushUrl(buildRouteUrl("activity", { tab, preserveSearch: currentSearch() }), true);
    set({ activeActivityTab: tab });
  },

  setFileFilter: (fileFilter) => {
    const state = get();
    pushUrl(
      buildRouteUrl("files", {
        remoteId: state.selectedRemoteId,
        query: state.searchQuery,
        filter: fileFilter,
        preserveSearch: currentSearch(),
      }),
      true,
    );
    set({ fileFilter });
  },

  selectRemote: (id) => get().navigate("files", { remoteId: id }),
  selectFolder: (id) => set({ selectedFolderId: id }),

  setRemoteMode: (remoteId, mode) =>
    set((state) => ({ remotes: setRemoteModeInList(state.remotes, remoteId, mode) })),

  setMirrorDirection: (remoteId, mirrorDirection) =>
    set((state) => ({ remotes: mapRemoteById(state.remotes, remoteId, (r) => ({ ...r, mirrorDirection })) })),

  setSoftDeleteArchive: (remoteId, softDeleteArchive) =>
    set((state) => ({ remotes: mapRemoteById(state.remotes, remoteId, (r) => ({ ...r, softDeleteArchive })) })),

  setVfsCacheMode: (remoteId, vfsCacheMode) =>
    set((state) => ({ remotes: mapRemoteById(state.remotes, remoteId, (r) => ({ ...r, vfsCacheMode })) })),

  setVfsCacheLimitGb: (remoteId, vfsCacheLimitGb) =>
    set((state) => ({ remotes: mapRemoteById(state.remotes, remoteId, (r) => ({ ...r, vfsCacheLimitGb })) })),

  toggleZeroKnowledge: (remoteId) =>
    set((state) => ({
      remotes: mapRemoteById(state.remotes, remoteId, (r) => ({
        ...r,
        zeroKnowledgeEncrypted: !r.zeroKnowledgeEncrypted,
      })),
    })),

  updateIgnorePatterns: (remoteId, ignorePatterns) =>
    set((state) => ({ remotes: mapRemoteById(state.remotes, remoteId, (r) => ({ ...r, ignorePatterns })) })),

  updateGlobalSettings: ({ vfsGlobalCachePath, vfsGlobalQuotaGb, defaultIgnorePatterns }) =>
    set({ vfsGlobalCachePath, vfsGlobalQuotaGb, defaultIgnorePatterns }),

  purgeVfsCache: (remoteId) =>
    set((state) => ({ remotes: mapRemoteById(state.remotes, remoteId, (r) => ({ ...r, vfsCacheUsedGb: 0 })) })),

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
    set((state) => ({ remotes: toggleFolderSyncInRemotes(state.remotes, remoteId, folderId) })),

  toggleFolderPin: (remoteId, folderId, withUndo = false) => {
    const folder = findRemoteFolder(get().remotes, remoteId, folderId);
    if (!folder) return;
    const nextPinned = !folder.pinnedOffline;
    set((prev) => ({
      remotes: setFolderPinnedInRemotes(prev.remotes, remoteId, folderId, nextPinned),
    }));
    if (withUndo) {
      get().pushToast({
        tone: "info",
        message: nextPinned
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
        transfers: applyPauseToTransfers(state.transfers, nextPaused),
      };
    }),

  retryFailedTransfers: () =>
    set((state) => ({ transfers: requeueFailedTransfers(state.transfers) })),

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
          preserveSearch: currentSearch(),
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

  setEngineStatus: (engineStatus) => set({ engineStatus }),

  ingestEngineTelemetry: (snapshot) =>
    set((state) => applyEngineTelemetryToState(state, snapshot)),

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
      remotes: clearConflictsInRemotes(state.remotes),
      activityLogs: [
        buildConflictLogEntry(state.selectedRemoteId, conflictId, resolution),
        ...state.activityLogs,
      ],
    })),

  addRemote: (params) => {
    const newRemote = buildNewRemote(params, get().defaultIgnorePatterns);
    pushUrl(buildRouteUrl("files", { remoteId: newRemote.id }), false);
    set((state) => ({
      remotes: [...state.remotes, newRemote],
      selectedRemoteId: newRemote.id,
      previousRemoteId: newRemote.id,
      selectedFolderId: newRemote.rootFolders[0].id,
      activeRoute: "files",
    }));
  },
}));
