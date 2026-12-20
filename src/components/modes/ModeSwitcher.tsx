import { useEffect, useState } from "react";
import { Check, Cloud, Copy, HardDrive, Pin } from "lucide-react";
import { StorageMode } from "../../lib/ipc";
import { SegmentedOption, SegmentedSwitch } from "../ui/SegmentedSwitch";

interface ModeSwitcherProps {
  mode: StorageMode;
  mountTarget: string;
  localMirrorPath: string;
  onModeChange: (mode: StorageMode) => void;
}

const MODE_OPTIONS: SegmentedOption<StorageMode>[] = [
  {
    value: "stream",
    label: "Stream",
    icon: <Cloud className="h-3.5 w-3.5" strokeWidth={1.5} />,
    title: "Stream Mount (Ctrl+1)",
  },
  {
    value: "hybrid",
    label: "Hybrid",
    icon: <Pin className="h-3.5 w-3.5" strokeWidth={1.5} />,
    title: "Hybrid Smart Pinning (Ctrl+2)",
  },
  {
    value: "mirror",
    label: "Mirror",
    icon: <HardDrive className="h-3.5 w-3.5" strokeWidth={1.5} />,
    title: "Full Offline Mirror (Ctrl+3)",
  },
];

export function ModeSwitcher({
  mode,
  mountTarget,
  localMirrorPath,
  onModeChange,
}: ModeSwitcherProps) {
  const [copied, setCopied] = useState(false);
  const activePath = mode === "mirror" ? localMirrorPath : mountTarget;

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activePath);
      setCopied(true);
    } catch {
      setCopied(true);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <SegmentedSwitch<StorageMode>
        value={mode}
        onValueChange={onModeChange}
        options={MODE_OPTIONS}
        ariaLabel="Storage sync mode"
      />

      <div className="inline-flex h-8 max-w-[260px] items-center gap-1.5 rounded-control border border-hairline bg-recessed px-2.5">
        <span
          className="min-w-0 truncate font-mono text-[12px] text-ink-default select-text"
          title={activePath}
        >
          {activePath}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label={copied ? "Path copied" : "Copy active mount path"}
          title={copied ? "Copied" : "Copy path"}
          className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-xs text-ink-muted hover:bg-hover hover:text-ink-strong cursor-pointer"
        >
          {copied ? (
            <Check className="h-3.5 w-3.5 text-success" strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <Copy className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
  );
}
