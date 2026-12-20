import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Pause,
  Play,
} from "lucide-react";
import { formatBytes, formatEta, useStrataStore } from "../../stores/useStrataStore";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";

export function TransferHub() {
  const transfers = useStrataStore((s) => s.transfers);
  const conflicts = useStrataStore((s) => s.conflicts);
  const expanded = useStrataStore((s) => s.transferHubExpanded);
  const transfersPaused = useStrataStore((s) => s.transfersPaused);
  const setExpanded = useStrataStore((s) => s.setTransferHubExpanded);
  const toggleAllTransfersPaused = useStrataStore((s) => s.toggleAllTransfersPaused);
  const navigate = useStrataStore((s) => s.navigate);
  const setConflictModalOpen = useStrataStore((s) => s.setConflictModalOpen);

  const activeTransfers = transfers.filter((t) => t.status === "active");
  const totalSpeed = activeTransfers.reduce(
    (sum, t) => sum + (t.speedBytesPerSec ?? 0),
    0,
  );
  const avgProgress =
    activeTransfers.length > 0
      ? activeTransfers.reduce((sum, t) => sum + t.progressPercent, 0) /
        activeTransfers.length /
        100
      : 0;

  return (
    <div
      className={`flex w-full flex-col border-t border-hairline bg-surface text-ink-default transition-[height] duration-[var(--strata-dur-base)] ease-[var(--strata-ease-out)] ${
        expanded ? "h-[220px]" : "h-9"
      }`}
    >
      {/* Collapsed 36px status strip */}
      <div className="flex h-9 shrink-0 items-center justify-between gap-3 px-3.5 select-none">
        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          aria-expanded={expanded}
          className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
        >
          {expanded ? (
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-ink-muted" strokeWidth={1.5} aria-hidden="true" />
          ) : (
            <ChevronUp className="h-3.5 w-3.5 shrink-0 text-ink-muted" strokeWidth={1.5} aria-hidden="true" />
          )}
          <span className="truncate text-[12px] font-medium text-ink-strong">
            {transfersPaused
              ? "Transfers paused"
              : activeTransfers.length > 0
                ? `${activeTransfers.length} active transfer${activeTransfers.length === 1 ? "" : "s"}`
                : "All synced - Idle"}
          </span>

          <div className="hidden h-[5px] w-28 overflow-hidden rounded-full border border-hairline bg-recessed sm:block">
            <div
              className="h-full origin-left rounded-full bg-accent transition-transform duration-[var(--strata-dur-slow)] ease-[var(--strata-ease-out)]"
              style={{ transform: `scaleX(${activeTransfers.length > 0 ? avgProgress : 0})` }}
            />
          </div>

          <span className="hidden font-mono text-[11px] tabular-nums text-ink-muted sm:inline">
            {totalSpeed > 0 ? `${formatBytes(totalSpeed)}/s` : "-"}
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-1.5">
          {conflicts.length > 0 ? (
            <button
              type="button"
              onClick={() => setConflictModalOpen(true, conflicts[0].id)}
              className="cursor-pointer"
            >
              <Badge tone="danger">
                <AlertTriangle className="h-3 w-3" strokeWidth={1.5} aria-hidden="true" />
                {conflicts.length} Conflict{conflicts.length === 1 ? "" : "s"}
              </Badge>
            </button>
          ) : null}

          <Button
            size="icon"
            variant="ghost"
            aria-label={transfersPaused ? "Resume all transfers" : "Pause all transfers"}
            onClick={toggleAllTransfersPaused}
          >
            {transfersPaused ? (
              <Play className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            ) : (
              <Pause className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            )}
          </Button>

          <Button
            size="sm"
            variant="ghost"
            onClick={() => navigate("activity")}
          >
            <span className="hidden sm:inline">Console</span>
            <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
          </Button>
        </div>
      </div>

      {/* Expanded queue list */}
      {expanded ? (
        <div className="min-h-0 flex-1 overflow-y-auto border-t border-hairline divide-y divide-hairline">
          {transfers.length === 0 ? (
            <div className="flex h-full items-center justify-center text-[12px] text-ink-muted">
              No active transfers.
            </div>
          ) : (
            transfers.map((tx) => (
              <div
                key={tx.id}
                className="flex h-10 items-center gap-3 px-4 text-[12px]"
              >
                {tx.direction === "upload" ? (
                  <ArrowUp className="h-3.5 w-3.5 shrink-0 text-accent-text" strokeWidth={1.5} aria-hidden="true" />
                ) : (
                  <ArrowDown className="h-3.5 w-3.5 shrink-0 text-info" strokeWidth={1.5} aria-hidden="true" />
                )}
                <span className="min-w-0 flex-1 truncate font-mono text-ink-strong" title={tx.fileName}>
                  {tx.fileName}
                </span>
                <span className="hidden w-20 shrink-0 text-right font-mono text-[11px] tabular-nums text-ink-muted sm:inline">
                  {tx.speedBytesPerSec ? `${formatBytes(tx.speedBytesPerSec)}/s` : "-"}
                </span>
                <span className="hidden w-12 shrink-0 text-right font-mono text-[11px] tabular-nums text-ink-muted md:inline">
                  {formatEta(tx.etaSeconds)}
                </span>
                <div className="w-20 shrink-0">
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
            ))
          )}
        </div>
      ) : null}
    </div>
  );
}
