import { useMemo, useState } from "react";
import { ShieldCheck, Trash2 } from "lucide-react";
import { fetchSystemCapabilities } from "../lib/ipc";
import { MotionMode, ThemeMode } from "../lib/theme";
import { useStrataStore } from "../stores/useStrataStore";
import { PageHeader } from "../components/ux/PageHeader";
import { PageSection } from "../components/ux/PageSection";
import { DataStateBoundary } from "../components/ux/DataStateBoundary";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { DialogShell } from "../components/ui/DialogShell";
import { SegmentedOption, SegmentedSwitch } from "../components/ui/SegmentedSwitch";

const THEME_OPTIONS: SegmentedOption<ThemeMode>[] = [
  { value: "dark", label: "Dark" },
  { value: "light", label: "Light" },
  { value: "system", label: "System" },
];

const MOTION_OPTIONS: SegmentedOption<MotionMode>[] = [
  { value: "system", label: "System" },
  { value: "reduced", label: "Reduced" },
];

export default function SettingsRoute() {
  const themeMode = useStrataStore((s) => s.themeMode);
  const motionMode = useStrataStore((s) => s.motionMode);
  const setThemeMode = useStrataStore((s) => s.setThemeMode);
  const setMotionMode = useStrataStore((s) => s.setMotionMode);
  const capabilities = useStrataStore((s) => s.capabilities);
  const setCapabilities = useStrataStore((s) => s.setCapabilities);
  const storedCachePath = useStrataStore((s) => s.vfsGlobalCachePath);
  const storedQuotaGb = useStrataStore((s) => s.vfsGlobalQuotaGb);
  const storedIgnore = useStrataStore((s) => s.defaultIgnorePatterns);
  const updateGlobalSettings = useStrataStore((s) => s.updateGlobalSettings);
  const purgeAllVfsCache = useStrataStore((s) => s.purgeAllVfsCache);
  const remotes = useStrataStore((s) => s.remotes);
  const pushToast = useStrataStore((s) => s.pushToast);

  const [cachePath, setCachePath] = useState(storedCachePath);
  const [quotaGb, setQuotaGb] = useState(storedQuotaGb);
  const [ignoreDraft, setIgnoreDraft] = useState(storedIgnore.join("\n"));
  const [purgeConfirmOpen, setPurgeConfirmOpen] = useState(false);

  const totalCacheUsedGb = remotes.reduce((sum, r) => sum + r.vfsCacheUsedGb, 0);

  const isDirty = useMemo(
    () =>
      cachePath !== storedCachePath ||
      quotaGb !== storedQuotaGb ||
      ignoreDraft !== storedIgnore.join("\n"),
    [cachePath, quotaGb, ignoreDraft, storedCachePath, storedQuotaGb, storedIgnore],
  );

  const handleSave = () => {
    const patterns = ignoreDraft
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    updateGlobalSettings({
      vfsGlobalCachePath: cachePath.trim() || storedCachePath,
      vfsGlobalQuotaGb: quotaGb,
      defaultIgnorePatterns: patterns,
    });
    pushToast({ tone: "success", message: "Saved global engine preferences." });
  };

  const handleDiscard = () => {
    setCachePath(storedCachePath);
    setQuotaGb(storedQuotaGb);
    setIgnoreDraft(storedIgnore.join("\n"));
  };

  const handleRunDoctor = async () => {
    const caps = await fetchSystemCapabilities();
    setCapabilities(caps);
    pushToast({
      tone: caps.rcloneAvailable && caps.mountDriverReady ? "success" : "warning",
      message: `Diagnostics complete: ${caps.mountDriverName}`,
    });
  };

  return (
    <div className="flex min-h-full flex-col">
      <PageHeader
        title="System Settings"
        actions={
          <Button variant="secondary" size="sm" onClick={handleRunDoctor}>
            <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            <span>Run Doctor</span>
          </Button>
        }
      />

      <PageSection
        title="Appearance & Motion"
        description="Theme polarity and reduced-motion preferences persist locally."
        maxWidth="720px"
      >
        <div className="flex flex-col gap-3 rounded-panel border border-hairline bg-surface p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[13px] font-medium text-ink-strong">Appearance</div>
              <div className="text-[12px] text-ink-muted">
                Choose Obsidian Dark, Paper Light, or follow OS theme.
              </div>
            </div>
            <SegmentedSwitch<ThemeMode>
              value={themeMode}
              onValueChange={setThemeMode}
              options={THEME_OPTIONS}
              ariaLabel="Theme polarity"
            />
          </div>

          <div className="border-t border-hairline pt-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[13px] font-medium text-ink-strong">Reduced Motion</div>
              <div className="text-[12px] text-ink-muted">
                Collapse UI transition durations to 0.01ms.
              </div>
            </div>
            <SegmentedSwitch<MotionMode>
              value={motionMode}
              onValueChange={setMotionMode}
              options={MOTION_OPTIONS}
              ariaLabel="Motion preference"
            />
          </div>
        </div>
      </PageSection>

      <PageSection
        title="VFS Cache & Default Ignore Rules"
        description="Global defaults applied to newly mounted remotes."
        maxWidth="720px"
      >
        <div className="space-y-4 rounded-panel border border-hairline bg-surface p-4">
          <div>
            <label
              htmlFor="settings-cache-path"
              className="mb-1 block text-[12px] font-medium text-ink-strong"
            >
              VFS Cache Directory
            </label>
            <input
              id="settings-cache-path"
              type="text"
              value={cachePath}
              onChange={(e) => setCachePath(e.target.value)}
              className="h-8 w-full rounded-control border border-border-strong bg-recessed px-2.5 font-mono text-[12px] text-ink-strong"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label
                htmlFor="settings-quota-slider"
                className="text-[12px] font-medium text-ink-strong"
              >
                Max Cache Quota
              </label>
              <span className="font-mono text-[12px] tabular-nums text-ink-strong">
                {quotaGb} GiB
              </span>
            </div>
            <input
              id="settings-quota-slider"
              type="range"
              min={5}
              max={250}
              step={5}
              value={quotaGb}
              onChange={(e) => setQuotaGb(Number(e.target.value))}
              className="w-full accent-accent cursor-pointer"
            />
          </div>

          <div>
            <label
              htmlFor="settings-ignore-rules"
              className="mb-1 block text-[12px] font-medium text-ink-strong"
            >
              Default .strataignore Patterns
            </label>
            <textarea
              id="settings-ignore-rules"
              rows={5}
              value={ignoreDraft}
              onChange={(e) => setIgnoreDraft(e.target.value)}
              className="w-full rounded-control border border-border-strong bg-recessed p-2.5 font-mono text-[12px] leading-[1.5] text-ink-strong"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-3">
            <div className="text-[12px] text-ink-muted">
              Current local cache across all remotes:{" "}
              <span className="font-mono tabular-nums text-ink-strong">
                {totalCacheUsedGb.toFixed(1)} GiB
              </span>
            </div>
            <Button
              variant="danger"
              size="sm"
              onClick={() => setPurgeConfirmOpen(true)}
            >
              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
              <span>Purge Local VFS Cache</span>
            </Button>
          </div>
        </div>
      </PageSection>

      <PageSection
        title="Platform Diagnostics"
        description="Runtime health of OS Keyring, mount driver, and rclone rcd endpoint."
        maxWidth="720px"
        borderBottom={false}
      >
        <DataStateBoundary
          status={capabilities ? "populated" : "loading"}
          onRetry={handleRunDoctor}
        >
          {capabilities ? (
            <div className="divide-y divide-hairline rounded-panel border border-hairline bg-surface">
              <div className="flex items-center justify-between gap-3 px-4 py-2.5 text-[12.5px]">
                <span className="text-ink-muted">OS Keyring</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[12px] text-ink-strong">
                    {capabilities.keyringBackend}
                  </span>
                  <Badge tone="success">CONNECTED</Badge>
                </div>
              </div>
              <div className="flex items-center justify-between gap-3 px-4 py-2.5 text-[12.5px]">
                <span className="text-ink-muted">Mount Driver</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[12px] text-ink-strong">
                    {capabilities.mountDriverName}
                  </span>
                  <Badge tone={capabilities.mountDriverReady ? "success" : "danger"}>
                    {capabilities.mountDriverReady ? "READY" : "MISSING"}
                  </Badge>
                </div>
              </div>
              <div className="flex items-center justify-between gap-3 px-4 py-2.5 text-[12.5px]">
                <span className="text-ink-muted">RPC Transport</span>
                <span className="font-mono text-[12px] text-ink-strong">
                  {capabilities.rcEndpointType}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 px-4 py-2.5 text-[12.5px]">
                <span className="text-ink-muted">rclone Version</span>
                <span className="font-mono text-[12px] text-ink-strong">
                  {capabilities.rcloneVersion}
                </span>
              </div>
            </div>
          ) : null}
        </DataStateBoundary>
      </PageSection>

      {/* Sticky save bar rendered only when isDirty */}
      {isDirty ? (
        <div className="sticky bottom-0 z-10 mt-auto border-t border-hairline bg-surface px-4 py-2.5">
          <div className="mx-auto flex w-full max-w-[720px] items-center justify-between gap-3">
            <span className="text-[12px] font-medium text-warning">
              Unsaved changes pending.
            </span>
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" onClick={handleDiscard}>
                Discard
              </Button>
              <Button variant="primary" size="sm" onClick={handleSave}>
                Save Changes
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Tier-2 Purge All Cache Modal */}
      <DialogShell
        open={purgeConfirmOpen}
        onOpenChange={setPurgeConfirmOpen}
        title="Purge Local VFS Cache"
        description={`Evict ${totalCacheUsedGb.toFixed(1)} GiB of cached blocks across ${remotes.length} connected remote(s).`}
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
                purgeAllVfsCache();
                setPurgeConfirmOpen(false);
                pushToast({
                  tone: "success",
                  message: "Purged all local VFS cache directories.",
                });
              }}
            >
              Purge Cache
            </Button>
          </>
        }
      >
        <p className="text-[12.5px] leading-[1.5] text-ink-default">
          Pinned files currently synced in Mirror or Hybrid mode will be re-verified against remote hashes automatically.
        </p>
      </DialogShell>
    </div>
  );
}
