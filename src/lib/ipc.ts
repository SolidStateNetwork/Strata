/**
 * Core Storage Modes supported by Strata (ADR-003).
 */
export type StorageMode = "stream" | "hybrid" | "mirror";

/**
 * Mirror Synchronization Directions (architecture/03-sync-and-mirror-modes.md).
 */
export type MirrorDirection =
  | "bidirectional"
  | "upload_backup"
  | "download_mirror";

/**
 * VFS Cache Profiles for Stream & Hybrid Mounts (architecture/02-rclone-engine-and-vfs-architecture.md).
 */
export type VfsCacheMode = "full" | "writes" | "minimal";

/**
 * Supported Cloud Provider Families.
 */
export type CloudProvider =
  | "gdrive"
  | "onedrive"
  | "dropbox"
  | "protondrive"
  | "nextcloud"
  | "s3";

export type StrataErrorCode =
  | "RCLONE_BINARY_MISSING"
  | "RCLONE_VERSION_UNSUPPORTED"
  | "RCD_SPAWN_FAILED"
  | "RCD_AUTH_FAILED"
  | "RCD_UNREACHABLE"
  | "RCD_SOCKET_SECURITY_VIOLATION"
  | "RCD_PROTOCOL_ERROR"
  | "INVALID_INPUT"
  | "INTERNAL_ERROR";

export interface StrataError {
  code: StrataErrorCode;
  message: string;
  recoverable: boolean;
  remediation: string;
}

export type EngineLifecycleState =
  | "stopped"
  | "starting"
  | "running"
  | "degraded"
  | "stopping";

export interface EngineStatusSnapshot {
  state: EngineLifecycleState;
  rcloneAvailable: boolean;
  rcloneVersion: string;
  rcEndpointType: string;
  rcEndpoint: string;
  pid: number | null;
  lastHealthcheckIso: string | null;
  lastError: StrataError | null;
}

export interface ActiveRcTransfer {
  id: string;
  remoteId: string;
  fileName: string;
  direction: "upload" | "download";
  progressPercent: number;
  speedBytesPerSec: number | null;
  etaSeconds: number | null;
  bytesTransferred: number;
  sizeBytes: number | null;
}

export interface EngineTelemetrySnapshot {
  timestampMs: number;
  engineState: EngineLifecycleState;
  speedBytesPerSec: number;
  uploadSpeedBytesPerSec: number;
  downloadSpeedBytesPerSec: number;
  bytesTransferred: number;
  totalBytes: number;
  etaSeconds: number | null;
  errorCount: number;
  activeTransfers: ActiveRcTransfer[];
}

export interface FolderNode {
  id: string;
  name: string;
  path: string;
  sizeBytes: number;
  selectedForSync: boolean;
  pinnedOffline: boolean;
  encrypted: boolean;
  syncState: "synced" | "streaming" | "syncing" | "conflict";
  children?: FolderNode[];
}

export interface CloudRemote {
  id: string;
  name: string;
  provider: CloudProvider;
  accountLabel: string;
  mode: StorageMode;
  mountTarget: string;
  localMirrorPath: string;
  mirrorDirection: MirrorDirection;
  softDeleteArchive: boolean;
  vfsCacheMode: VfsCacheMode;
  vfsCacheLimitGb: number;
  vfsCacheUsedGb: number;
  zeroKnowledgeEncrypted: boolean;
  usedBytes: number;
  totalBytes: number;
  status: "online" | "syncing" | "mounted" | "paused" | "conflict";
  ignorePatterns: string[];
  rootFolders: FolderNode[];
}

export interface TransferItem {
  id: string;
  remoteId: string;
  fileName: string;
  direction: "upload" | "download";
  progressPercent: number;
  speedBytesPerSec: number | null;
  etaSeconds: number | null;
  sizeBytes: number | null;
  status: "active" | "completed" | "queued" | "paused" | "failed";
}

export interface ActivityLogEntry {
  id: string;
  timestampIso: string;
  level: "info" | "warn" | "error";
  remoteId: string;
  message: string;
}

export interface ConflictItem {
  id: string;
  remoteId: string;
  relativePath: string;
  localModifiedIso: string;
  localSizeBytes: number;
  localHashPrefix: string;
  remoteModifiedIso: string;
  remoteSizeBytes: number;
  remoteHashPrefix: string;
}

export interface SystemCapabilities {
  platform: string;
  rcloneAvailable: boolean;
  rcloneVersion: string;
  mountDriverName: string;
  mountDriverReady: boolean;
  keyringBackend: string;
  rcEndpointType: string;
}

export type AppRoute = "files" | "activity" | "onboarding" | "settings";

/**
 * Checks whether the frontend is executing inside a Tauri v2 WebView.
 */
export function isTauriRuntime(): boolean {
  return (
    typeof window !== "undefined" &&
    ("__TAURI_INTERNALS__" in window || "__TAURI__" in window)
  );
}

async function invokeTauri<T>(
  command: string,
  args?: Record<string, unknown>,
): Promise<T> {
  const { invoke } = await import("@tauri-apps/api/core");
  return args ? invoke<T>(command, args) : invoke<T>(command);
}

function isWindowsUserAgent(): boolean {
  return (
    typeof navigator !== "undefined" &&
    navigator.platform.toLowerCase().includes("win")
  );
}

function buildPreviewCapabilities(): SystemCapabilities {
  const isWin = isWindowsUserAgent();
  return {
    platform: isWin ? "windows" : "linux",
    rcloneAvailable: true,
    rcloneVersion: "rclone v1.68.2 (rcd JSON-RPC ready)",
    mountDriverName: isWin
      ? "WinFsp (Drive Letter Mount)"
      : "FUSE3 (fusermount3)",
    mountDriverReady: true,
    keyringBackend: isWin
      ? "Windows Credential Manager (DPAPI)"
      : "Freedesktop SecretService (OS Keyring)",
    rcEndpointType: isWin
      ? "Authenticated Loopback (127.0.0.1:0 ephemeral)"
      : "Unix Domain Socket ($XDG_RUNTIME_DIR/strata/rc.sock)",
  };
}

function buildPreviewEngineStatus(): EngineStatusSnapshot {
  const isWin = isWindowsUserAgent();
  return {
    state: "running",
    rcloneAvailable: true,
    rcloneVersion: "rclone v1.68.2 (rcd JSON-RPC ready)",
    rcEndpointType: isWin
      ? "Authenticated Loopback (127.0.0.1:0 ephemeral)"
      : "Unix Domain Socket ($XDG_RUNTIME_DIR/strata/rc.sock, chmod 0600)",
    rcEndpoint: isWin
      ? "http://127.0.0.1:<ephemeral>"
      : "unix://$XDG_RUNTIME_DIR/strata/rc.sock",
    pid: null,
    lastHealthcheckIso: null,
    lastError: null,
  };
}

/**
 * Normalizes unknown IPC rejection values into a typed `StrataError`.
 */
export function normalizeStrataError(err: unknown): StrataError {
  if (err && typeof err === "object") {
    const record = err as Record<string, unknown>;
    if (
      typeof record.code === "string" &&
      typeof record.message === "string" &&
      typeof record.recoverable === "boolean" &&
      typeof record.remediation === "string"
    ) {
      return {
        code: record.code as StrataErrorCode,
        message: record.message,
        recoverable: record.recoverable,
        remediation: record.remediation,
      };
    }
  }
  const message =
    err instanceof Error ? err.message : typeof err === "string" ? err : "Unexpected engine error";
  return {
    code: "INTERNAL_ERROR",
    message,
    recoverable: true,
    remediation: "Retry the action or run diagnostics from System Settings.",
  };
}

/**
 * Masks any embedded URL userinfo and normalizes home-relative paths for safe UI display.
 */
export function maskEndpointForDisplay(endpoint: string): string {
  const scrubbedUserinfo = endpoint.replace(
    /([a-zA-Z][a-zA-Z0-9+.-]*:\/\/)[^/@\s]+@/g,
    "$1<REDACTED>@",
  );
  return scrubbedUserinfo.replace(
    /(?:\/home\/[^/\s]+|\/Users\/[^/\s]+|[A-Za-z]:\\Users\\[^\\\s]+)/g,
    "~",
  );
}

/**
 * Typed IPC wrapper around `get_system_capabilities` in `src-tauri/src/ipc/mod.rs`.
 */
export async function fetchSystemCapabilities(): Promise<SystemCapabilities> {
  if (isTauriRuntime()) {
    try {
      return await invokeTauri<SystemCapabilities>("get_system_capabilities");
    } catch {
      // Fallback below if command fails during early prototype load
    }
  }
  return buildPreviewCapabilities();
}

export async function fetchEngineStatus(): Promise<EngineStatusSnapshot> {
  if (!isTauriRuntime()) {
    return buildPreviewEngineStatus();
  }
  return invokeTauri<EngineStatusSnapshot>("get_engine_status");
}

export async function startRcloneEngine(): Promise<EngineStatusSnapshot> {
  if (!isTauriRuntime()) {
    return buildPreviewEngineStatus();
  }
  return invokeTauri<EngineStatusSnapshot>("start_rclone_engine");
}

export async function stopRcloneEngine(): Promise<EngineStatusSnapshot> {
  if (!isTauriRuntime()) {
    return { ...buildPreviewEngineStatus(), state: "stopped", pid: null };
  }
  return invokeTauri<EngineStatusSnapshot>("stop_rclone_engine");
}

export async function pollEngineTelemetry(): Promise<EngineTelemetrySnapshot | null> {
  if (!isTauriRuntime()) {
    return null;
  }
  return invokeTauri<EngineTelemetrySnapshot>("poll_engine_telemetry");
}

/**
 * Subscribes to throttled `"strata://telemetry"` events from the Rust engine controller.
 * No-ops safely outside the Tauri WebView runtime to keep browser previews clean.
 */
export async function subscribeEngineTelemetry(
  onSnapshot: (snapshot: EngineTelemetrySnapshot) => void,
): Promise<() => void> {
  if (!isTauriRuntime()) {
    return () => {};
  }
  const { listen } = await import("@tauri-apps/api/event");
  const unlisten = await listen<EngineTelemetrySnapshot>(
    "strata://telemetry",
    (event) => {
      onSnapshot(event.payload);
    },
  );
  return unlisten;
}
