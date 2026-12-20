import React, { useEffect, useState } from "react";
import { Cloud, Database, HardDrive, Lock, Shield } from "lucide-react";
import { CloudProvider, StorageMode } from "../lib/ipc";
import { useStrataStore } from "../stores/useStrataStore";
import { PageHeader } from "../components/ux/PageHeader";
import { PageSection } from "../components/ux/PageSection";
import { DataStateBoundary } from "../components/ux/DataStateBoundary";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { SegmentedOption, SegmentedSwitch } from "../components/ui/SegmentedSwitch";
import { SwitchControl } from "../components/ui/SwitchControl";

const PROVIDERS: Array<{
  id: CloudProvider;
  label: string;
  desc: string;
  icon: React.ReactNode;
}> = [
  { id: "gdrive", label: "Google Drive", desc: "OAuth PKCE", icon: <Cloud className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" /> },
  { id: "onedrive", label: "OneDrive", desc: "OAuth PKCE", icon: <Cloud className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" /> },
  { id: "dropbox", label: "Dropbox", desc: "OAuth PKCE", icon: <Cloud className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" /> },
  { id: "s3", label: "S3 Compatible", desc: "Access key", icon: <Database className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" /> },
  { id: "nextcloud", label: "Nextcloud", desc: "WebDAV", icon: <HardDrive className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" /> },
  { id: "protondrive", label: "Proton Drive", desc: "End-to-end", icon: <Shield className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" /> },
];

const MODE_OPTIONS: SegmentedOption<StorageMode>[] = [
  { value: "stream", label: "Stream" },
  { value: "hybrid", label: "Hybrid" },
  { value: "mirror", label: "Mirror" },
];

export default function OnboardingRoute() {
  const addRemote = useStrataStore((s) => s.addRemote);
  const navigate = useStrataStore((s) => s.navigate);
  const previousRemoteId = useStrataStore((s) => s.previousRemoteId);
  const pushToast = useStrataStore((s) => s.pushToast);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [provider, setProvider] = useState<CloudProvider | null>("gdrive");
  const [remoteName, setRemoteName] = useState("My Cloud Drive");
  const [accountLabel, setAccountLabel] = useState("account@example.org");
  const [mode, setMode] = useState<StorageMode>("hybrid");
  const [enableCrypt, setEnableCrypt] = useState(false);

  // Ephemeral vault passphrases strictly in local React state (never Zustand/localStorage)
  const [passphrase, setPassphrase] = useState("");
  const [confirmPassphrase, setConfirmPassphrase] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const wipeSecrets = () => {
    setPassphrase("");
    setConfirmPassphrase("");
  };

  useEffect(() => {
    return () => {
      setPassphrase("");
      setConfirmPassphrase("");
    };
  }, []);

  const isWindows =
    typeof navigator !== "undefined" && navigator.platform.toLowerCase().includes("win");
  const slug = remoteName.trim().replace(/\s+/g, "") || "Remote";
  const pathPreview = isWindows ? "Z:\\" : `~/Cloud/${slug}`;

  const handleCancel = () => {
    wipeSecrets();
    navigate("files", { remoteId: previousRemoteId || undefined });
  };

  const handleBack = () => {
    setFormError(null);
    if (step === 3) {
      wipeSecrets();
      setStep(2);
    } else if (step === 2) {
      setStep(1);
    }
  };

  const handleSubmit = () => {
    setFormError(null);
    if (!provider) {
      setFormError("Select a provider to continue.");
      return;
    }
    if (enableCrypt) {
      if (passphrase.length < 8) {
        setFormError("Vault passphrase must be at least 8 characters.");
        return;
      }
      if (passphrase !== confirmPassphrase) {
        setFormError("Vault passphrases do not match.");
        return;
      }
    }

    const name = remoteName.trim() || "New Cloud Remote";
    wipeSecrets();
    addRemote({
      name,
      provider,
      accountLabel: accountLabel.trim() || "user@example.org",
      mode,
      zeroKnowledgeEncrypted: enableCrypt,
    });
    pushToast({
      tone: "success",
      message: `Connected ${name}${enableCrypt ? " with encrypted vault" : ""}.`,
    });
  };

  return (
    <div className="flex min-h-full flex-col">
      <PageHeader
        title={`Step ${step} of 3: Connect Cloud Provider`}
        badge={<Badge tone="neutral">ONBOARDING</Badge>}
        actions={
          <Button variant="secondary" size="sm" onClick={handleCancel}>
            Cancel
          </Button>
        }
      />

      <PageSection maxWidth="640px" borderBottom={false} className="flex-1 py-6">
        <DataStateBoundary
          status={formError ? "error" : "populated"}
          error={formError}
          errorCode="VALIDATION"
          onRetry={() => setFormError(null)}
        >
          <div className="rounded-panel border border-hairline bg-surface p-5">
            {step === 1 ? (
              <div className="space-y-4">
                <div>
                  <h2 className="text-[14px] font-semibold text-ink-strong">
                    Choose a cloud storage provider
                  </h2>
                  <p className="mt-1 text-[12px] text-ink-muted">
                    Credentials are sealed locally in your operating system keyring.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3">
                  {PROVIDERS.map((p) => {
                    const active = provider === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setProvider(p.id)}
                        className={`flex h-16 flex-col justify-center gap-1 rounded-control border px-3 text-left cursor-pointer transition-[background-color,border-color] duration-[var(--strata-dur-instant)] ${
                          active
                            ? "border-accent bg-accent-subtle text-ink-strong"
                            : "border-hairline bg-canvas text-ink-default hover:bg-hover"
                        }`}
                      >
                        <div className="flex items-center gap-2 text-[12.5px] font-medium text-ink-strong">
                          <span className={active ? "text-accent-text" : "text-ink-muted"}>
                            {p.icon}
                          </span>
                          <span>{p.label}</span>
                        </div>
                        <span className="pl-6 font-mono text-[11px] text-ink-muted">
                          {p.desc}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {step === 2 ? (
              <div className="space-y-4">
                <div>
                  <h2 className="text-[14px] font-semibold text-ink-strong">
                    Configure remote name and initial mode
                  </h2>
                  <p className="mt-1 text-[12px] text-ink-muted">
                    You can switch between Stream, Hybrid, and Mirror at any time.
                  </p>
                </div>

                <div className="space-y-3">
                  <div>
                    <label
                      htmlFor="onboard-name"
                      className="mb-1 block text-[11.5px] font-medium text-ink-muted"
                    >
                      Remote Display Name
                    </label>
                    <input
                      id="onboard-name"
                      type="text"
                      value={remoteName}
                      onChange={(e) => setRemoteName(e.target.value)}
                      className="h-8 w-full rounded-control border border-border-strong bg-recessed px-2.5 text-[13px] text-ink-strong"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="onboard-account"
                      className="mb-1 block text-[11.5px] font-medium text-ink-muted"
                    >
                      Account Label
                    </label>
                    <input
                      id="onboard-account"
                      type="text"
                      value={accountLabel}
                      onChange={(e) => setAccountLabel(e.target.value)}
                      className="h-8 w-full rounded-control border border-border-strong bg-recessed px-2.5 font-mono text-[12px] text-ink-strong"
                    />
                  </div>

                  <div>
                    <div className="mb-1.5 text-[11.5px] font-medium text-ink-muted">
                      Initial Sync Mode
                    </div>
                    <SegmentedSwitch<StorageMode>
                      value={mode}
                      onValueChange={setMode}
                      options={MODE_OPTIONS}
                      ariaLabel="Initial sync mode"
                    />
                  </div>

                  <div className="rounded-control border border-hairline bg-recessed px-3 py-2">
                    <div className="text-[11px] font-medium text-ink-muted">
                      Mount Target Preview ({isWindows ? "WinFsp" : "FUSE3"})
                    </div>
                    <div className="mt-0.5 font-mono text-[12px] text-ink-strong select-text">
                      {pathPreview}
                    </div>
                  </div>
                </div>
              </div>
            ) : null}

            {step === 3 ? (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="flex items-center gap-2 text-[14px] font-semibold text-ink-strong">
                      <Lock className="h-4 w-4 text-accent-text" strokeWidth={1.5} aria-hidden="true" />
                      <span>Zero-Knowledge Vault (rclone crypt)</span>
                    </h2>
                    <p className="mt-1 text-[12px] text-ink-muted">
                      Optional client-side encryption for filenames and file contents before upload.
                    </p>
                  </div>
                  <SwitchControl
                    checked={enableCrypt}
                    ariaLabel="Enable zero-knowledge crypt vault"
                    onCheckedChange={(checked) => {
                      setEnableCrypt(checked);
                      if (!checked) wipeSecrets();
                    }}
                  />
                </div>

                {enableCrypt ? (
                  <div className="space-y-3 rounded-control border border-hairline bg-canvas p-3.5">
                    <div>
                      <label
                        htmlFor="vault-pass"
                        className="mb-1 block text-[11.5px] font-medium text-ink-muted"
                      >
                        Vault Passphrase (ephemeral memory only)
                      </label>
                      <input
                        id="vault-pass"
                        type="password"
                        autoComplete="new-password"
                        value={passphrase}
                        onChange={(e) => setPassphrase(e.target.value)}
                        className="h-8 w-full rounded-control border border-border-strong bg-recessed px-2.5 font-mono text-[12px] text-ink-strong"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="vault-pass-confirm"
                        className="mb-1 block text-[11.5px] font-medium text-ink-muted"
                      >
                        Confirm Passphrase
                      </label>
                      <input
                        id="vault-pass-confirm"
                        type="password"
                        autoComplete="new-password"
                        value={confirmPassphrase}
                        onChange={(e) => setConfirmPassphrase(e.target.value)}
                        className="h-8 w-full rounded-control border border-border-strong bg-recessed px-2.5 font-mono text-[12px] text-ink-strong"
                      />
                    </div>
                    <p className="text-[11.5px] text-warning">
                      Passphrases cannot be recovered if lost. Values are cleared from memory immediately on submit, back, cancel, or unmount.
                    </p>
                  </div>
                ) : (
                  <div className="rounded-control border border-hairline bg-recessed px-3 py-3 text-[12px] text-ink-muted">
                    Standard provider transport encryption remains enabled. You can wrap specific folders in a vault later from the Inspector.
                  </div>
                )}
              </div>
            ) : null}

            {/* Footer controls */}
            <div className="mt-6 flex items-center justify-between border-t border-hairline pt-4">
              <Button
                variant="secondary"
                disabled={step === 1}
                onClick={handleBack}
              >
                Back
              </Button>

              {step < 3 ? (
                <Button
                  variant="primary"
                  disabled={step === 1 && !provider}
                  onClick={() => setStep(step === 1 ? 2 : 3)}
                >
                  Continue
                </Button>
              ) : (
                <Button variant="primary" onClick={handleSubmit}>
                  {enableCrypt ? "Create Vault" : "Connect Remote"}
                </Button>
              )}
            </div>
          </div>
        </DataStateBoundary>
      </PageSection>
    </div>
  );
}
