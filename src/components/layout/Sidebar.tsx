import {
  Activity,
  Cloud,
  Database,
  FolderTree,
  HardDrive,
  Lock,
  Plus,
  Settings,
  Shield,
} from "lucide-react";
import { CloudProvider } from "../../lib/ipc";
import { formatBytes, useStrataStore } from "../../stores/useStrataStore";
import { StrataMark } from "../ui/StrataMark";
import { Button } from "../ui/Button";
import { Badge } from "../ui/Badge";

function ProviderIcon({ provider }: { provider: CloudProvider }) {
  switch (provider) {
    case "s3":
      return <Database className="h-4 w-4 shrink-0 text-ink-default" strokeWidth={1.5} aria-hidden="true" />;
    case "protondrive":
      return <Shield className="h-4 w-4 shrink-0 text-accent-text" strokeWidth={1.5} aria-hidden="true" />;
    case "nextcloud":
      return <HardDrive className="h-4 w-4 shrink-0 text-info" strokeWidth={1.5} aria-hidden="true" />;
    default:
      return <Cloud className="h-4 w-4 shrink-0 text-ink-default" strokeWidth={1.5} aria-hidden="true" />;
  }
}

export function Sidebar() {
  const remotes = useStrataStore((s) => s.remotes);
  const selectedRemoteId = useStrataStore((s) => s.selectedRemoteId);
  const activeRoute = useStrataStore((s) => s.activeRoute);
  const conflicts = useStrataStore((s) => s.conflicts);
  const capabilities = useStrataStore((s) => s.capabilities);
  const engineStatus = useStrataStore((s) => s.engineStatus);
  const selectRemote = useStrataStore((s) => s.selectRemote);
  const navigate = useStrataStore((s) => s.navigate);

  const engineDotClass =
    engineStatus?.state === "running"
      ? "bg-success"
      : engineStatus?.state === "starting" || engineStatus?.state === "stopping"
        ? "bg-warning"
        : engineStatus?.state === "degraded" || capabilities?.rcloneAvailable === false
          ? "bg-danger"
          : engineStatus?.state === "stopped"
            ? "bg-border-strong"
            : "bg-success";

  const engineLabel =
    engineStatus?.state === "running"
      ? "Running"
      : engineStatus?.state === "starting"
        ? "Starting"
        : engineStatus?.state === "stopping"
          ? "Stopping"
          : engineStatus?.state === "degraded" || capabilities?.rcloneAvailable === false
            ? "Degraded"
            : engineStatus?.state === "stopped"
              ? "Stopped"
              : "Ready";

  const engineSubtitle = engineStatus?.lastError
    ? engineStatus.lastError.code
    : (capabilities?.mountDriverName ?? "Detecting mount driver...");

  return (
    <div className="flex h-full min-h-0 flex-col bg-surface text-ink-default select-none">
      {/* Brand header */}
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-hairline px-3.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <StrataMark className="h-5 w-5 shrink-0 text-ink-strong" />
          <span className="truncate text-[14px] font-semibold tracking-[-0.02em] text-ink-strong">
            Strata
          </span>
        </div>
        <Badge tone="neutral">v0.1</Badge>
      </div>

      {/* Scrollable navigation region */}
      <div className="min-h-0 flex-1 overflow-y-auto px-2 py-2.5">
        <div className="px-2 pb-1.5 text-[11px] font-medium uppercase tracking-[0.04em] text-ink-muted">
          Remotes
        </div>

        <nav aria-label="Connected cloud remotes" className="flex flex-col gap-1">
          {remotes.map((remote) => {
            const active = activeRoute === "files" && selectedRemoteId === remote.id;
            const ratio =
              remote.totalBytes > 0
                ? Math.min(1, Math.max(0, remote.usedBytes / remote.totalBytes))
                : 0;
            return (
              <button
                key={remote.id}
                type="button"
                onClick={() => selectRemote(remote.id)}
                className={`relative flex h-[52px] w-full flex-col justify-center gap-1 rounded-control px-2.5 text-left cursor-pointer border transition-[background-color,border-color] duration-[var(--strata-dur-instant)] ${
                  active
                    ? "bg-accent-subtle border-hairline text-ink-strong"
                    : "bg-transparent border-transparent text-ink-default hover:bg-hover"
                }`}
              >
                {active ? (
                  <span
                    className="absolute inset-y-1.5 left-0 w-[2px] rounded-full bg-accent-indicator"
                    aria-hidden="true"
                  />
                ) : null}
                <div className="flex min-w-0 items-center gap-2">
                  <ProviderIcon provider={remote.provider} />
                  <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium text-ink-strong">
                    {remote.name}
                  </span>
                  {remote.zeroKnowledgeEncrypted ? (
                    <Lock
                      className="h-3.5 w-3.5 shrink-0 text-accent-text"
                      strokeWidth={1.5}
                      aria-label="Encrypted vault"
                    />
                  ) : null}
                </div>

                <div className="flex items-center gap-2 pl-6">
                  <div className="h-[6px] flex-1 overflow-hidden rounded-full bg-recessed border border-hairline">
                    <div
                      className={`h-full origin-left rounded-full transition-transform duration-[var(--strata-dur-slow)] ease-[var(--strata-ease-out)] ${
                        ratio >= 0.98
                          ? "bg-danger"
                          : ratio >= 0.85
                            ? "bg-warning"
                            : "bg-accent"
                      }`}
                      style={{ transform: `scaleX(${ratio})` }}
                    />
                  </div>
                  <span className="shrink-0 font-mono text-[11px] tabular-nums text-ink-muted">
                    {formatBytes(remote.usedBytes)}
                  </span>
                </div>
              </button>
            );
          })}
        </nav>

        <div className="mt-2 px-1">
          <Button
            variant="secondary"
            size="sm"
            className="w-full justify-start"
            onClick={() => navigate("onboarding")}
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            <span>Add Remote</span>
          </Button>
        </div>

        {/* Workspace links */}
        <div className="mt-5 px-2 pb-1.5 text-[11px] font-medium uppercase tracking-[0.04em] text-ink-muted">
          Workspace
        </div>
        <nav aria-label="Workspace views" className="flex flex-col gap-0.5">
          <button
            type="button"
            onClick={() => navigate("files", { remoteId: selectedRemoteId })}
            className={`flex h-8 w-full items-center gap-2 rounded-control px-2.5 text-[12.5px] font-medium cursor-pointer transition-[background-color] duration-[var(--strata-dur-instant)] ${
              activeRoute === "files"
                ? "bg-hover text-ink-strong"
                : "text-ink-default hover:bg-hover hover:text-ink-strong"
            }`}
          >
            <FolderTree className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            <span className="truncate">Explorer</span>
          </button>

          <button
            type="button"
            onClick={() => navigate("activity")}
            className={`flex h-8 w-full items-center justify-between gap-2 rounded-control px-2.5 text-[12.5px] font-medium cursor-pointer transition-[background-color] duration-[var(--strata-dur-instant)] ${
              activeRoute === "activity"
                ? "bg-hover text-ink-strong"
                : "text-ink-default hover:bg-hover hover:text-ink-strong"
            }`}
          >
            <span className="flex min-w-0 items-center gap-2">
              <Activity className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              <span className="truncate">Transfers &amp; Activity</span>
            </span>
            {conflicts.length > 0 ? (
              <Badge tone="danger">{conflicts.length}</Badge>
            ) : null}
          </button>

          <button
            type="button"
            onClick={() => navigate("settings")}
            className={`flex h-8 w-full items-center gap-2 rounded-control px-2.5 text-[12.5px] font-medium cursor-pointer transition-[background-color] duration-[var(--strata-dur-instant)] ${
              activeRoute === "settings"
                ? "bg-hover text-ink-strong"
                : "text-ink-default hover:bg-hover hover:text-ink-strong"
            }`}
          >
            <Settings className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            <span className="truncate">System Settings</span>
          </button>
        </nav>
      </div>

      {/* Bottom engine telemetry */}
      <div className="shrink-0 border-t border-hairline bg-recessed px-3 py-2.5 font-mono text-[11px] leading-[1.45] text-ink-muted">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-ink-strong">
            <span
              className={`h-1.5 w-1.5 rounded-full ${engineDotClass}`}
              aria-hidden="true"
            />
            rclone rcd
          </span>
          <span className="tabular-nums text-ink-muted">{engineLabel}</span>
        </div>
        <div className="mt-1 truncate" title={engineSubtitle}>
          {engineSubtitle}
        </div>
      </div>
    </div>
  );
}
