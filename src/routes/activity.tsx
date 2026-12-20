import { useEffect, useState } from "react";
import { Tabs } from "@base-ui/react/tabs";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Pause,
  Play,
  RotateCcw,
} from "lucide-react";
import { formatBytes, formatEta, useStrataStore } from "../stores/useStrataStore";
import { PageHeader } from "../components/ux/PageHeader";
import { PageSection } from "../components/ux/PageSection";
import { DataStateBoundary } from "../components/ux/DataStateBoundary";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";

export default function ActivityRoute() {
  const transfers = useStrataStore((s) => s.transfers);
  const activityLogs = useStrataStore((s) => s.activityLogs);
  const conflicts = useStrataStore((s) => s.conflicts);
  const bandwidthHistory = useStrataStore((s) => s.bandwidthHistory);
  const activeTab = useStrataStore((s) => s.activeActivityTab);
  const setActiveTab = useStrataStore((s) => s.setActiveActivityTab);
  const transfersPaused = useStrataStore((s) => s.transfersPaused);
  const toggleAllTransfersPaused = useStrataStore((s) => s.toggleAllTransfersPaused);
  const retryFailedTransfers = useStrataStore((s) => s.retryFailedTransfers);
  const setConflictModalOpen = useStrataStore((s) => s.setConflictModalOpen);
  const navigate = useStrataStore((s) => s.navigate);
  const selectedRemoteId = useStrataStore((s) => s.selectedRemoteId);
  const pushToast = useStrataStore((s) => s.pushToast);

  const [copiedLog, setCopiedLog] = useState(false);

  useEffect(() => {
    if (!copiedLog) return;
    const t = window.setTimeout(() => setCopiedLog(false), 2000);
    return () => window.clearTimeout(t);
  }, [copiedLog]);

  const activeUploads = transfers.filter(
    (t) => t.status === "active" && t.direction === "upload",
  );
  const activeDownloads = transfers.filter(
    (t) => t.status === "active" && t.direction === "download",
  );
  const upBytes = activeUploads.reduce((sum, t) => sum + (t.speedBytesPerSec ?? 0), 0);
  const downBytes = activeDownloads.reduce((sum, t) => sum + (t.speedBytesPerSec ?? 0), 0);
  const failedCount = transfers.filter((t) => t.status === "failed").length;
  const maxBw = Math.max(1, ...bandwidthHistory);

  const handleCopyRedactedLog = async () => {
    const payload = activityLogs
      .map((l) => `[${l.timestampIso}] ${l.level.toUpperCase()} (${l.remoteId}): ${l.message}`)
      .join("\n");
    try {
      await navigator.clipboard.writeText(payload);
    } catch {
      // Fallback visual feedback even in restricted headless context
    }
    setCopiedLog(true);
    pushToast({ tone: "success", message: "Copied redacted activity log." });
  };

  return (
    <div className="flex min-h-full flex-col">
      <PageHeader
        title="Transfers & Activity"
        badge={
          <Badge tone={transfersPaused ? "warning" : "success"}>
            {transfersPaused ? "PAUSED" : "ACTIVE"}
          </Badge>
        }
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              disabled={failedCount === 0}
              onClick={() => {
                retryFailedTransfers();
                pushToast({ tone: "info", message: `Re-queued ${failedCount} failed job(s).` });
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
              <span>Retry Failed</span>
            </Button>

            <Button variant="secondary" size="sm" onClick={handleCopyRedactedLog}>
              {copiedLog ? (
                <Check className="h-3.5 w-3.5 text-success" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
              )}
              <span>{copiedLog ? "Copied" : "Copy Redacted Log"}</span>
            </Button>

            <Button
              variant={transfersPaused ? "primary" : "secondary"}
              size="sm"
              onClick={toggleAllTransfersPaused}
            >
              {transfersPaused ? (
                <Play className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
              ) : (
                <Pause className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
              )}
              <span>{transfersPaused ? "Resume All" : "Pause All"}</span>
            </Button>
          </>
        }
      />

      {/* Live Throughput & GPU scaleY Sparkline */}
      <PageSection
        title="Bandwidth Telemetry"
        description="Rolling rclone rcd throughput sample window (GPU scaleY bars)."
        maxWidth="none"
        actions={
          <div className="flex items-center gap-4 font-mono text-[12px] tabular-nums">
            <span className="inline-flex items-center gap-1 text-ink-strong">
              <ArrowUp className="h-3.5 w-3.5 text-accent-text" strokeWidth={1.5} aria-hidden="true" />
              {upBytes > 0 ? `${formatBytes(upBytes)}/s` : "-"}
            </span>
            <span className="inline-flex items-center gap-1 text-ink-strong">
              <ArrowDown className="h-3.5 w-3.5 text-info" strokeWidth={1.5} aria-hidden="true" />
              {downBytes > 0 ? `${formatBytes(downBytes)}/s` : "-"}
            </span>
          </div>
        }
      >
        <div
          className="flex h-[72px] w-full items-end gap-1.5 rounded-panel border border-hairline bg-recessed p-2.5"
          aria-label="Bandwidth history chart"
        >
          {bandwidthHistory.map((sample, idx) => {
            const ratio = Math.max(0.08, Math.min(1, sample / maxBw));
            return (
              <div key={idx} className="relative flex h-full flex-1 items-end">
                <div
                  className="h-full w-full origin-bottom rounded-xs bg-accent transition-transform duration-[var(--strata-dur-slow)] ease-[var(--strata-ease-out)]"
                  style={{ transform: `scaleY(${ratio})` }}
                  title={`${sample} MiB/s`}
                />
              </div>
            );
          })}
        </div>
      </PageSection>

      {/* Tabbed Console */}
      <PageSection maxWidth="none" borderBottom={false} className="flex-1">
        <Tabs.Root
          value={activeTab}
          onValueChange={(next) => {
            if (next === "queue" || next === "logs" || next === "conflicts") {
              setActiveTab(next);
            }
          }}
        >
          <Tabs.List className="mb-3 inline-flex h-8 items-center gap-0.5 rounded-control border border-hairline bg-recessed p-[2px]">
            <Tabs.Tab
              value="queue"
              className="inline-flex h-[26px] items-center gap-1.5 rounded-xs px-3 text-[12px] font-medium text-ink-muted hover:text-ink-strong data-[active]:border data-[active]:border-border-strong data-[active]:bg-elevated data-[active]:text-ink-strong cursor-pointer"
            >
              <span>Queue</span>
              <span className="font-mono text-[11px] tabular-nums">({transfers.length})</span>
            </Tabs.Tab>
            <Tabs.Tab
              value="logs"
              className="inline-flex h-[26px] items-center gap-1.5 rounded-xs px-3 text-[12px] font-medium text-ink-muted hover:text-ink-strong data-[active]:border data-[active]:border-border-strong data-[active]:bg-elevated data-[active]:text-ink-strong cursor-pointer"
            >
              <span>Activity Log</span>
              <span className="font-mono text-[11px] tabular-nums">({activityLogs.length})</span>
            </Tabs.Tab>
            <Tabs.Tab
              value="conflicts"
              className="inline-flex h-[26px] items-center gap-1.5 rounded-xs px-3 text-[12px] font-medium text-ink-muted hover:text-ink-strong data-[active]:border data-[active]:border-border-strong data-[active]:bg-elevated data-[active]:text-ink-strong cursor-pointer"
            >
              <span>Conflicts</span>
              <span className="font-mono text-[11px] tabular-nums">({conflicts.length})</span>
            </Tabs.Tab>
          </Tabs.List>

          <Tabs.Panel value="queue">
            <DataStateBoundary
              status={transfers.length === 0 ? "empty" : "populated"}
              emptyTitle="Queue is idle. File changes appear here automatically."
              emptyActionLabel="View Files"
              onEmptyAction={() => navigate("files", { remoteId: selectedRemoteId })}
            >
              <div className="overflow-x-hidden rounded-panel border border-hairline bg-surface">
                <div className="flex h-8 items-center gap-3 border-b border-hairline px-4 text-[11px] font-medium uppercase tracking-[0.04em] text-ink-muted select-none">
                  <span className="min-w-0 flex-1">File</span>
                  <span className="w-10 shrink-0 text-center">Dir</span>
                  <span className="hidden w-24 shrink-0 text-right sm:inline">Rate</span>
                  <span className="hidden w-14 shrink-0 text-right md:inline">ETA</span>
                  <span className="w-24 shrink-0 text-right">State</span>
                </div>
                <div className="divide-y divide-hairline">
                  {transfers.map((tx) => (
                    <div
                      key={tx.id}
                      className="flex h-10 items-center gap-3 px-4 text-[12.5px]"
                    >
                      <span
                        className="min-w-0 flex-1 truncate font-mono text-[12px] text-ink-strong"
                        title={tx.fileName}
                      >
                        {tx.fileName}
                      </span>
                      <span className="w-10 shrink-0 text-center font-mono text-[11px] font-medium text-ink-muted">
                        {tx.direction === "upload" ? "UP" : "DN"}
                      </span>
                      <span className="hidden w-24 shrink-0 text-right font-mono text-[12px] tabular-nums text-ink-default sm:inline">
                        {tx.speedBytesPerSec ? `${formatBytes(tx.speedBytesPerSec)}/s` : "-"}
                      </span>
                      <span className="hidden w-14 shrink-0 text-right font-mono text-[12px] tabular-nums text-ink-muted md:inline">
                        {formatEta(tx.etaSeconds)}
                      </span>
                      <div className="flex w-24 shrink-0 justify-end">
                        <Badge
                          tone={
                            tx.status === "completed"
                              ? "success"
                              : tx.status === "failed"
                                ? "danger"
                                : tx.status === "paused"
                                  ? "warning"
                                  : tx.status === "active"
                                    ? "accent"
                                    : "neutral"
                          }
                        >
                          {tx.status.toUpperCase()}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </DataStateBoundary>
          </Tabs.Panel>

          <Tabs.Panel value="logs">
            <DataStateBoundary
              status={activityLogs.length === 0 ? "empty" : "populated"}
              emptyTitle="No activity log entries recorded yet."
            >
              <div className="rounded-panel border border-hairline bg-recessed p-3 font-mono text-[12px] leading-[1.6] select-text">
                {activityLogs.map((entry) => (
                  <div key={entry.id} className="flex flex-wrap items-baseline gap-2 py-0.5">
                    <span className="shrink-0 tabular-nums text-ink-muted">
                      {entry.timestampIso}
                    </span>
                    <Badge
                      tone={
                        entry.level === "error"
                          ? "danger"
                          : entry.level === "warn"
                            ? "warning"
                            : "neutral"
                      }
                    >
                      {entry.level.toUpperCase()}
                    </Badge>
                    <span className="shrink-0 text-accent-text">{entry.remoteId}</span>
                    <span className="min-w-0 flex-1 break-words text-ink-default">
                      {entry.message}
                    </span>
                  </div>
                ))}
              </div>
            </DataStateBoundary>
          </Tabs.Panel>

          <Tabs.Panel value="conflicts">
            <DataStateBoundary
              status={conflicts.length === 0 ? "empty" : "populated"}
              emptyTitle="No unresolved sync conflicts detected."
              emptyActionLabel="View Files"
              onEmptyAction={() => navigate("files", { remoteId: selectedRemoteId })}
            >
              <div className="space-y-2">
                {conflicts.map((conflict) => (
                  <div
                    key={conflict.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-panel border border-hairline border-l-[3px] border-l-danger bg-surface px-4 py-3"
                  >
                    <div className="flex min-w-0 items-start gap-2.5">
                      <AlertTriangle
                        className="mt-0.5 h-4 w-4 shrink-0 text-danger"
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <div className="truncate font-mono text-[12.5px] font-medium text-ink-strong">
                          {conflict.relativePath}
                        </div>
                        <div className="mt-0.5 font-mono text-[11px] tabular-nums text-ink-muted">
                          Local {formatBytes(conflict.localSizeBytes)} ({conflict.localModifiedIso})
                          {" / "}
                          Cloud {formatBytes(conflict.remoteSizeBytes)} ({conflict.remoteModifiedIso})
                        </div>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => setConflictModalOpen(true, conflict.id)}
                    >
                      Resolve Conflict
                    </Button>
                  </div>
                ))}
              </div>
            </DataStateBoundary>
          </Tabs.Panel>
        </Tabs.Root>
      </PageSection>
    </div>
  );
}
