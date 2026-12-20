import React, { useState } from "react";
import { RadioGroup } from "@base-ui/react/radio-group";
import { Radio } from "@base-ui/react/radio";
import {
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUpFromLine,
  Lock,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { CloudRemote, MirrorDirection, VfsCacheMode } from "../../lib/ipc";
import { useStrataStore } from "../../stores/useStrataStore";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { DialogShell } from "../ui/DialogShell";
import { SwitchControl } from "../ui/SwitchControl";

interface InspectorDrawerProps {
  remote: CloudRemote;
}

const DIRECTION_OPTIONS: Array<{
  value: MirrorDirection;
  label: string;
  desc: string;
  icon: React.ReactNode;
}> = [
  {
    value: "bidirectional",
    label: "Two-Way Sync",
    desc: "Local and cloud stay mirrored",
    icon: <ArrowLeftRight className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />,
  },
  {
    value: "upload_backup",
    label: "Upload Backup",
    desc: "Local changes pushed to cloud",
    icon: <ArrowUpFromLine className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />,
  },
  {
    value: "download_mirror",
    label: "Download Mirror",
    desc: "Cloud changes pulled locally",
    icon: <ArrowDownToLine className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />,
  },
];

const VFS_PROFILES: Array<{ value: VfsCacheMode; label: string }> = [
  { value: "full", label: "Balanced (full)" },
  { value: "writes", label: "Light (writes)" },
  { value: "minimal", label: "Zero-Disk (minimal)" },
];

export function InspectorDrawer({ remote }: InspectorDrawerProps) {
  const setMirrorDirection = useStrataStore((s) => s.setMirrorDirection);
  const setSoftDeleteArchive = useStrataStore((s) => s.setSoftDeleteArchive);
  const setVfsCacheMode = useStrataStore((s) => s.setVfsCacheMode);
  const setVfsCacheLimitGb = useStrataStore((s) => s.setVfsCacheLimitGb);
  const toggleZeroKnowledge = useStrataStore((s) => s.toggleZeroKnowledge);
  const updateIgnorePatterns = useStrataStore((s) => s.updateIgnorePatterns);
  const purgeVfsCache = useStrataStore((s) => s.purgeVfsCache);
  const disconnectRemote = useStrataStore((s) => s.disconnectRemote);
  const pushToast = useStrataStore((s) => s.pushToast);

  const [newRule, setNewRule] = useState("");
  const [purgeConfirmOpen, setPurgeConfirmOpen] = useState(false);
  const [disconnectConfirmOpen, setDisconnectConfirmOpen] = useState(false);

  const cacheRatio =
    remote.vfsCacheLimitGb > 0
      ? Math.min(1, Math.max(0, remote.vfsCacheUsedGb / remote.vfsCacheLimitGb))
      : 0;

  const handleAddRule = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newRule.trim();
    if (!trimmed) return;
    if (remote.ignorePatterns.includes(trimmed)) {
      setNewRule("");
      return;
    }
    updateIgnorePatterns(remote.id, [...remote.ignorePatterns, trimmed]);
    setNewRule("");
  };

  const handleRemoveRule = (rule: string) => {
    const prev = remote.ignorePatterns;
    updateIgnorePatterns(
      remote.id,
      prev.filter((p) => p !== rule),
    );
    pushToast({
      tone: "info",
      message: `Removed ignore rule "${rule}".`,
      undoLabel: "Undo",
      onUndo: () => updateIgnorePatterns(remote.id, prev),
    });
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-surface text-ink-default">
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-hairline px-4">
        <div className="min-w-0">
          <h2 className="truncate text-[13px] font-semibold text-ink-strong">
            Policy Inspector
          </h2>
          <p className="truncate font-mono text-[11px] text-ink-muted">
            {remote.accountLabel}
          </p>
        </div>
        <Badge tone={remote.mode === "stream" ? "info" : remote.mode === "mirror" ? "success" : "accent"}>
          {remote.mode.toUpperCase()}
        </Badge>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto divide-y divide-hairline">
        {/* Mirror Direction */}
        <div className="px-4 py-3">
          <div className="mb-2 text-[11.5px] font-medium text-ink-muted">
            Mirror Direction
          </div>
          <RadioGroup
            aria-label="Mirror direction"
            value={remote.mirrorDirection}
            onValueChange={(next) => {
              if (typeof next === "string") {
                setMirrorDirection(remote.id, next as MirrorDirection);
              }
            }}
            className="flex flex-col gap-1.5"
          >
            {DIRECTION_OPTIONS.map((opt) => {
              const active = remote.mirrorDirection === opt.value;
              return (
                <Radio.Root
                  key={opt.value}
                  value={opt.value}
                  className={`flex items-center gap-2.5 rounded-control border px-2.5 py-2 text-left cursor-pointer transition-[background-color,border-color] duration-[var(--strata-dur-instant)] ${
                    active
                      ? "border-border-strong bg-accent-subtle text-ink-strong"
                      : "border-hairline bg-canvas text-ink-default hover:bg-hover"
                  }`}
                >
                  <span className={active ? "text-accent-text" : "text-ink-muted"}>
                    {opt.icon}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[12.5px] font-medium text-ink-strong">
                      {opt.label}
                    </div>
                    <div className="text-[11px] text-ink-muted">{opt.desc}</div>
                  </div>
                </Radio.Root>
              );
            })}
          </RadioGroup>
        </div>

        {/* Safety Archive & Crypt */}
        <div className="flex flex-col gap-3 px-4 py-3">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[12.5px] font-medium text-ink-strong">
                Soft-Delete Archive
              </div>
              <div className="text-[11px] text-ink-muted">
                Move deleted files to .strata-archive
              </div>
            </div>
            <SwitchControl
              checked={remote.softDeleteArchive}
              ariaLabel="Toggle soft-delete archive"
              onCheckedChange={(checked) => setSoftDeleteArchive(remote.id, checked)}
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[12.5px] font-medium text-ink-strong">
                <Lock className="h-3.5 w-3.5 text-accent-text" strokeWidth={1.5} aria-hidden="true" />
                <span>Zero-Knowledge Vault</span>
              </div>
              <div className="text-[11px] text-ink-muted">
                Client-side rclone crypt encryption
              </div>
            </div>
            <SwitchControl
              checked={remote.zeroKnowledgeEncrypted}
              ariaLabel="Toggle zero-knowledge encryption"
              onCheckedChange={() => toggleZeroKnowledge(remote.id)}
            />
          </div>
        </div>

        {/* VFS Cache Profile */}
        <div className="px-4 py-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-[11.5px] font-medium text-ink-muted">
              VFS Cache Profile
            </span>
            <span className="font-mono text-[11px] tabular-nums text-ink-strong">
              {remote.vfsCacheUsedGb.toFixed(1)} / {remote.vfsCacheLimitGb} GiB
            </span>
          </div>

          <div className="mb-2.5 h-[6px] w-full overflow-hidden rounded-full border border-hairline bg-recessed">
            <div
              className={`h-full origin-left rounded-full transition-transform duration-[var(--strata-dur-slow)] ease-[var(--strata-ease-out)] ${
                cacheRatio >= 0.98
                  ? "bg-danger"
                  : cacheRatio >= 0.85
                    ? "bg-warning"
                    : "bg-accent"
              }`}
              style={{ transform: `scaleX(${cacheRatio})` }}
            />
          </div>

          <div className="mb-2.5 flex flex-col gap-1">
            {VFS_PROFILES.map((p) => {
              const active = remote.vfsCacheMode === p.value;
              return (
                <button
                  key={p.value}
                  type="button"
                  onClick={() => setVfsCacheMode(remote.id, p.value)}
                  className={`flex h-7 items-center justify-between rounded-xs border px-2 text-[12px] cursor-pointer ${
                    active
                      ? "border-border-strong bg-elevated font-medium text-ink-strong"
                      : "border-transparent text-ink-muted hover:bg-hover hover:text-ink-strong"
                  }`}
                >
                  <span>{p.label}</span>
                  {active ? (
                    <span className="h-1.5 w-1.5 rounded-full bg-accent-indicator" aria-hidden="true" />
                  ) : null}
                </button>
              );
            })}
          </div>

          <label className="mb-2 block text-[11px] text-ink-muted" htmlFor="inspector-vfs-quota">
            Cache Quota Limit ({remote.vfsCacheLimitGb} GiB)
          </label>
          <input
            id="inspector-vfs-quota"
            type="range"
            min={5}
            max={100}
            step={5}
            value={remote.vfsCacheLimitGb}
            onChange={(e) => setVfsCacheLimitGb(remote.id, Number(e.target.value))}
            className="w-full accent-accent cursor-pointer"
          />

          <Button
            variant="secondary"
            size="sm"
            className="mt-2.5 w-full"
            onClick={() => setPurgeConfirmOpen(true)}
          >
            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            <span>Purge Cache</span>
          </Button>
        </div>

        {/* .strataignore Rules */}
        <div className="px-4 py-3">
          <div className="mb-2 text-[11.5px] font-medium text-ink-muted">
            .strataignore Rules
          </div>
          <form onSubmit={handleAddRule} className="mb-2 flex gap-1.5">
            <input
              type="text"
              value={newRule}
              onChange={(e) => setNewRule(e.target.value)}
              placeholder="*.log or build/"
              aria-label="Add ignore pattern"
              className="h-8 min-w-0 flex-1 rounded-control border border-border-strong bg-recessed px-2 font-mono text-[12px] text-ink-strong placeholder:text-ink-muted"
            />
            <Button size="icon" variant="secondary" type="submit" aria-label="Add ignore rule" className="h-8 w-8">
              <Plus className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            </Button>
          </form>
          <div className="flex flex-wrap gap-1.5">
            {remote.ignorePatterns.map((pattern) => (
              <span
                key={pattern}
                className="inline-flex h-6 items-center gap-1 rounded-xs border border-hairline bg-recessed px-1.5 font-mono text-[11px] text-ink-default"
              >
                <span>{pattern}</span>
                <button
                  type="button"
                  aria-label={`Remove ignore pattern ${pattern}`}
                  onClick={() => handleRemoveRule(pattern)}
                  className="inline-flex h-4 w-4 items-center justify-center rounded-xs text-ink-muted hover:bg-hover hover:text-ink-strong cursor-pointer"
                >
                  <X className="h-3 w-3" strokeWidth={1.5} aria-hidden="true" />
                </button>
              </span>
            ))}
          </div>
        </div>

        {/* Danger Zone */}
        <div className="px-4 py-3">
          <Button
            variant="danger"
            size="sm"
            className="w-full"
            onClick={() => setDisconnectConfirmOpen(true)}
          >
            Disconnect Remote
          </Button>
        </div>
      </div>

      {/* Tier-2 Purge Cache Confirmation */}
      <DialogShell
        open={purgeConfirmOpen}
        onOpenChange={setPurgeConfirmOpen}
        title="Purge Local VFS Cache"
        description={`Removes ${remote.vfsCacheUsedGb.toFixed(1)} GiB of cached blocks for ${remote.name}. Cloud files remain untouched.`}
        maxWidth="460px"
        disableBackdropDismiss
        footer={
          <>
            <Button variant="secondary" onClick={() => setPurgeConfirmOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger-solid"
              onClick={() => {
                purgeVfsCache(remote.id);
                setPurgeConfirmOpen(false);
                pushToast({
                  tone: "success",
                  message: `Purged local VFS cache for ${remote.name}.`,
                });
              }}
            >
              Purge Cache
            </Button>
          </>
        }
      >
        <p className="text-[12.5px] leading-[1.5] text-ink-default">
          Pending uploads will finish before unpinned read blocks are evicted from disk.
        </p>
      </DialogShell>

      {/* Tier-2 Disconnect Remote Confirmation */}
      <DialogShell
        open={disconnectConfirmOpen}
        onOpenChange={setDisconnectConfirmOpen}
        title="Disconnect Remote"
        description={`Removes ${remote.name} (${remote.accountLabel}) from Strata.`}
        maxWidth="460px"
        disableBackdropDismiss
        footer={
          <>
            <Button variant="secondary" onClick={() => setDisconnectConfirmOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger-solid"
              onClick={() => {
                const name = remote.name;
                disconnectRemote(remote.id);
                setDisconnectConfirmOpen(false);
                pushToast({
                  tone: "warning",
                  message: `Disconnected ${name}.`,
                });
              }}
            >
              Disconnect Remote
            </Button>
          </>
        }
      >
        <p className="text-[12.5px] leading-[1.5] text-ink-default">
          Active mounts will be detached and local keyring credentials cleared. Remote cloud data will not be deleted.
        </p>
      </DialogShell>
    </div>
  );
}
