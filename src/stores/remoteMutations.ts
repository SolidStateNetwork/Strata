import {
  ActivityLogEntry,
  AppRoute,
  CloudProvider,
  CloudRemote,
  ConflictItem,
  EngineStatusSnapshot,
  EngineTelemetrySnapshot,
  MirrorDirection,
  StorageMode,
  SystemCapabilities,
  TransferItem,
  VfsCacheMode,
} from "../lib/ipc";
import type { MotionMode, ThemeMode } from "../lib/theme";
import type { ToastMessage } from "../components/ui/ToastRegion";
import {
  applyModeToFolders,
  clearConflictRecursive,
  findFolderRecursive,
  updateFolderRecursive,
} from "./treeHelpers";

export type FileFilterMode = "all" | "pinned" | "encrypted" | "conflict";
export type ActivityTab = "queue" | "logs" | "conflicts";

export interface AddRemoteParams {
  name: string;
  provider: CloudProvider;
  accountLabel: string;
  mode: StorageMode;
  zeroKnowledgeEncrypted: boolean;
}

export interface StrataState {
  activeRoute: AppRoute;
  previousRemoteId: string;
  activeActivityTab: ActivityTab;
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
  engineStatus: EngineStatusSnapshot | null;

  navigate: (route: AppRoute, opts?: { remoteId?: string; tab?: ActivityTab; replace?: boolean }) => void;
  syncFromLocation: () => void;
  setActiveActivityTab: (tab: ActivityTab) => void;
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
  setEngineStatus: (status: EngineStatusSnapshot) => void;
  ingestEngineTelemetry: (snapshot: EngineTelemetrySnapshot) => void;
  pushToast: (toast: Omit<ToastMessage, "id">) => void;
  dismissToast: (id: string) => void;
  resolveConflict: (conflictId: string, resolution: "keep_local" | "keep_remote" | "keep_both") => void;
  addRemote: (params: AddRemoteParams) => void;
}

export function pushUrl(url: string, replace = false): void {
  if (typeof window === "undefined") return;
  if (replace) {
    window.history.replaceState({}, "", url);
  } else if (window.location.pathname + window.location.search !== url) {
    window.history.pushState({}, "", url);
  }
}

export function toFilterMode(val: string): FileFilterMode {
  return val === "pinned" || val === "encrypted" || val === "conflict" ? val : "all";
}

export function toActivityTab(val: string): ActivityTab {
  return val === "logs" || val === "conflicts" ? val : "queue";
}

export function mapRemoteById(
  remotes: CloudRemote[],
  remoteId: string,
  updater: (remote: CloudRemote) => CloudRemote,
): CloudRemote[] {
  return remotes.map((r) => (r.id === remoteId ? updater(r) : r));
}

export function setRemoteModeInList(
  remotes: CloudRemote[],
  remoteId: string,
  mode: StorageMode,
): CloudRemote[] {
  return mapRemoteById(remotes, remoteId, (r) => ({
    ...r,
    mode,
    rootFolders: applyModeToFolders(r.rootFolders, mode),
  }));
}

export function toggleFolderSyncInRemotes(
  remotes: CloudRemote[],
  remoteId: string,
  folderId: string,
): CloudRemote[] {
  return mapRemoteById(remotes, remoteId, (r) => ({
    ...r,
    rootFolders: updateFolderRecursive(r.rootFolders, folderId, (node) => ({
      ...node,
      selectedForSync: !node.selectedForSync,
    })),
  }));
}

export function findRemoteFolder(
  remotes: CloudRemote[],
  remoteId: string,
  folderId: string,
) {
  const remote = remotes.find((r) => r.id === remoteId);
  return remote ? findFolderRecursive(remote.rootFolders, folderId) : null;
}

export function setFolderPinnedInRemotes(
  remotes: CloudRemote[],
  remoteId: string,
  folderId: string,
  pinnedOffline: boolean,
): CloudRemote[] {
  return mapRemoteById(remotes, remoteId, (r) => ({
    ...r,
    rootFolders: updateFolderRecursive(r.rootFolders, folderId, (node) => ({
      ...node,
      pinnedOffline,
      syncState: pinnedOffline ? "synced" : "streaming",
    })),
  }));
}

export function clearConflictsInRemotes(remotes: CloudRemote[]): CloudRemote[] {
  return remotes.map((r) => ({
    ...r,
    rootFolders: clearConflictRecursive(r.rootFolders),
  }));
}

export function buildConflictLogEntry(
  remoteId: string,
  conflictId: string,
  resolution: "keep_local" | "keep_remote" | "keep_both",
): ActivityLogEntry {
  return {
    id: `log-${Date.now()}`,
    timestampIso: new Date().toISOString().slice(0, 19).replace("T", " "),
    level: "info",
    remoteId,
    message: `Resolved conflict ${conflictId} via ${resolution}`,
  };
}

export function applyPauseToTransfers(
  transfers: TransferItem[],
  nextPaused: boolean,
): TransferItem[] {
  return transfers.map((t) =>
    t.status === "active" && nextPaused
      ? { ...t, status: "paused" }
      : t.status === "paused" && !nextPaused
        ? { ...t, status: "active" }
        : t,
  );
}

export function requeueFailedTransfers(transfers: TransferItem[]): TransferItem[] {
  return transfers.map((t) =>
    t.status === "failed"
      ? { ...t, status: "queued", speedBytesPerSec: null, etaSeconds: null }
      : t,
  );
}

export function buildNewRemote(
  { name, provider, accountLabel, mode, zeroKnowledgeEncrypted }: AddRemoteParams,
  defaultIgnorePatterns: string[],
): CloudRemote {
  const id = `${provider}-${Date.now()}`;
  const isWin =
    typeof navigator !== "undefined" && navigator.platform.toLowerCase().includes("win");
  const slug = name.replace(/\s+/g, "");

  return {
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
    ignorePatterns: [...defaultIgnorePatterns],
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
}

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

export function applyEngineTelemetryToState(
  state: StrataState,
  snapshot: EngineTelemetrySnapshot,
): Partial<StrataState> {
  const mibPerSec = Math.round((snapshot.speedBytesPerSec / (1024 * 1024)) * 10) / 10;
  const nextBandwidth = [...state.bandwidthHistory.slice(-11), Math.max(0, mibPerSec)];

  const liveTransfers: TransferItem[] = snapshot.activeTransfers.map((tx) => ({
    id: tx.id,
    remoteId: tx.remoteId,
    fileName: tx.fileName,
    direction: tx.direction,
    progressPercent: Math.round(tx.progressPercent),
    speedBytesPerSec: tx.speedBytesPerSec,
    etaSeconds: tx.etaSeconds,
    sizeBytes: tx.sizeBytes,
    status: "active",
  }));
  const retainedHistory = state.transfers.filter(
    (t) => t.status === "completed" || t.status === "failed",
  );
  const mergedTransfers = [...liveTransfers, ...retainedHistory].slice(0, 50);

  return {
    bandwidthHistory: nextBandwidth,
    transfers: mergedTransfers,
    engineStatus: state.engineStatus
      ? { ...state.engineStatus, state: snapshot.engineState }
      : state.engineStatus,
  };
}
