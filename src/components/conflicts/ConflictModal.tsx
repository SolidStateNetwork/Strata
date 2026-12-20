import { AlertTriangle, Cloud, Laptop } from "lucide-react";
import { formatBytes, useStrataStore } from "../../stores/useStrataStore";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { DialogShell } from "../ui/DialogShell";

export function ConflictModal() {
  const open = useStrataStore((s) => s.conflictModalOpen);
  const setOpen = useStrataStore((s) => s.setConflictModalOpen);
  const conflicts = useStrataStore((s) => s.conflicts);
  const activeConflictId = useStrataStore((s) => s.activeConflictId);
  const resolveConflict = useStrataStore((s) => s.resolveConflict);
  const pushToast = useStrataStore((s) => s.pushToast);

  const conflict =
    conflicts.find((c) => c.id === activeConflictId) ?? conflicts[0] ?? null;

  const handleResolve = (resolution: "keep_local" | "keep_remote" | "keep_both") => {
    if (!conflict) return;
    resolveConflict(conflict.id, resolution);
    const label =
      resolution === "keep_local"
        ? "Kept local version"
        : resolution === "keep_remote"
          ? "Kept cloud version"
          : "Kept both versions";
    pushToast({ tone: "success", message: `${label} for ${conflict.relativePath}.` });
  };

  return (
    <DialogShell
      open={open && Boolean(conflict)}
      onOpenChange={(next) => setOpen(next)}
      title="Resolve Sync Conflict"
      description={conflict ? conflict.relativePath : "Select which version to preserve."}
      maxWidth="680px"
      headerActions={<Badge tone="danger">CONFLICT</Badge>}
      footer={
        <>
          <Button variant="secondary" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button variant="secondary" onClick={() => handleResolve("keep_both")}>
            Keep Both
          </Button>
          <Button variant="secondary" onClick={() => handleResolve("keep_remote")}>
            Keep Cloud
          </Button>
          <Button variant="primary" onClick={() => handleResolve("keep_local")}>
            Keep Local
          </Button>
        </>
      }
    >
      {conflict ? (
        <div className="space-y-3">
          <div className="flex items-start gap-2.5 rounded-control border border-hairline border-l-[3px] border-l-danger bg-danger-bg px-3 py-2 text-[12px] text-ink-strong">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger" strokeWidth={1.5} aria-hidden="true" />
            <span>
              Concurrent edits occurred on both endpoints. Compare metadata before selecting a winner.
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {/* Local Version */}
            <div className="rounded-panel border border-hairline bg-surface p-3">
              <div className="mb-2 flex items-center gap-2 text-[13px] font-semibold text-ink-strong">
                <Laptop className="h-4 w-4 text-accent-text" strokeWidth={1.5} aria-hidden="true" />
                <span>Local Version</span>
              </div>
              <dl className="space-y-1.5 text-[12px]">
                <div className="flex justify-between gap-2">
                  <dt className="text-ink-muted">Size</dt>
                  <dd className="font-mono tabular-nums text-ink-strong">
                    {formatBytes(conflict.localSizeBytes)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-ink-muted">Modified</dt>
                  <dd className="font-mono tabular-nums text-ink-strong">
                    {conflict.localModifiedIso}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-ink-muted">Hash</dt>
                  <dd className="font-mono tabular-nums text-ink-muted select-text">
                    {conflict.localHashPrefix}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Cloud Version */}
            <div className="rounded-panel border border-hairline bg-surface p-3">
              <div className="mb-2 flex items-center gap-2 text-[13px] font-semibold text-ink-strong">
                <Cloud className="h-4 w-4 text-info" strokeWidth={1.5} aria-hidden="true" />
                <span>Cloud Version</span>
              </div>
              <dl className="space-y-1.5 text-[12px]">
                <div className="flex justify-between gap-2">
                  <dt className="text-ink-muted">Size</dt>
                  <dd className="font-mono tabular-nums text-ink-strong">
                    {formatBytes(conflict.remoteSizeBytes)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-ink-muted">Modified</dt>
                  <dd className="font-mono tabular-nums text-ink-strong">
                    {conflict.remoteModifiedIso}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-ink-muted">Hash</dt>
                  <dd className="font-mono tabular-nums text-ink-muted select-text">
                    {conflict.remoteHashPrefix}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      ) : null}
    </DialogShell>
  );
}
