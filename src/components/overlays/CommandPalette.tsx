import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  Cloud,
  HardDrive,
  Pin,
  Plus,
  RotateCcw,
  Search,
  Settings,
  SunMoon,
} from "lucide-react";
import { useStrataStore } from "../../stores/useStrataStore";
import { resolveEffectiveMode } from "../../lib/theme";
import { DialogShell } from "../ui/DialogShell";

interface PaletteItem {
  id: string;
  label: string;
  group: string;
  hint?: string;
  icon: React.ReactNode;
  run: () => void;
}

export function CommandPalette() {
  const open = useStrataStore((s) => s.commandPaletteOpen);
  const setOpen = useStrataStore((s) => s.setCommandPaletteOpen);
  const remotes = useStrataStore((s) => s.remotes);
  const selectedRemoteId = useStrataStore((s) => s.selectedRemoteId);
  const navigate = useStrataStore((s) => s.navigate);
  const setRemoteMode = useStrataStore((s) => s.setRemoteMode);
  const themeMode = useStrataStore((s) => s.themeMode);
  const setThemeMode = useStrataStore((s) => s.setThemeMode);
  const resetSplitLayout = useStrataStore((s) => s.resetSplitLayout);
  const pushToast = useStrataStore((s) => s.pushToast);

  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const items = useMemo<PaletteItem[]>(() => {
    const effective = resolveEffectiveMode(themeMode);
    const list: PaletteItem[] = [
      {
        id: "nav-activity",
        label: "Open Transfers & Activity Console",
        group: "Navigation",
        icon: <Activity className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />,
        run: () => navigate("activity"),
      },
      {
        id: "nav-onboarding",
        label: "Add Cloud Remote",
        group: "Navigation",
        icon: <Plus className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />,
        run: () => navigate("onboarding"),
      },
      {
        id: "nav-settings",
        label: "Open System Settings",
        group: "Navigation",
        icon: <Settings className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />,
        run: () => navigate("settings"),
      },
      {
        id: "mode-stream",
        label: "Switch Active Remote to Stream Mount",
        group: "Modes",
        hint: "Ctrl+1",
        icon: <Cloud className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />,
        run: () => {
          if (selectedRemoteId) setRemoteMode(selectedRemoteId, "stream");
        },
      },
      {
        id: "mode-hybrid",
        label: "Switch Active Remote to Hybrid Smart Pinning",
        group: "Modes",
        hint: "Ctrl+2",
        icon: <Pin className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />,
        run: () => {
          if (selectedRemoteId) setRemoteMode(selectedRemoteId, "hybrid");
        },
      },
      {
        id: "mode-mirror",
        label: "Switch Active Remote to Full Offline Mirror",
        group: "Modes",
        hint: "Ctrl+3",
        icon: <HardDrive className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />,
        run: () => {
          if (selectedRemoteId) setRemoteMode(selectedRemoteId, "mirror");
        },
      },
      {
        id: "pref-theme",
        label: `Toggle Theme (Switch to ${effective === "dark" ? "Light" : "Dark"})`,
        group: "Preferences",
        icon: <SunMoon className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />,
        run: () => setThemeMode(effective === "dark" ? "light" : "dark"),
      },
      {
        id: "pref-reset-layout",
        label: "Reset Split Pane Layout",
        group: "Preferences",
        icon: <RotateCcw className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />,
        run: () => {
          resetSplitLayout();
          pushToast({ tone: "info", message: "Reset split pane layout to defaults." });
        },
      },
    ];

    for (const r of remotes) {
      list.push({
        id: `remote-${r.id}`,
        label: `Switch Remote: ${r.name}`,
        group: "Remotes",
        hint: r.mode,
        icon: <Cloud className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />,
        run: () => navigate("files", { remoteId: r.id }),
      });
    }

    return list;
  }, [
    navigate,
    pushToast,
    remotes,
    resetSplitLayout,
    selectedRemoteId,
    setRemoteMode,
    setThemeMode,
    themeMode,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) => i.label.toLowerCase().includes(q) || i.group.toLowerCase().includes(q),
    );
  }, [items, query]);

  return (
    <DialogShell
      open={open}
      onOpenChange={setOpen}
      title="Command Palette"
      description="Search routes, remotes, sync modes, and preferences"
      maxWidth="560px"
      hideHeader
    >
      <div className="flex h-11 items-center gap-2.5 border-b border-hairline bg-surface px-3.5">
        <Search className="h-4 w-4 shrink-0 text-ink-muted" strokeWidth={1.5} aria-hidden="true" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Type a command or remote name..."
          aria-label="Search commands"
          className="h-full min-w-0 flex-1 bg-transparent text-[13px] text-ink-strong placeholder:text-ink-muted focus:outline-none"
        />
        <kbd className="rounded-xs border border-hairline bg-recessed px-1.5 py-0.5 font-mono text-[11px] text-ink-muted">
          Esc
        </kbd>
      </div>

      <div className="max-h-[340px] overflow-y-auto p-1.5">
        {filtered.length === 0 ? (
          <div className="px-3 py-8 text-center text-[12px] text-ink-muted">
            No matching commands found.
          </div>
        ) : (
          filtered.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                item.run();
                setOpen(false);
              }}
              className="flex h-9 w-full items-center justify-between gap-2.5 rounded-control px-2.5 text-left text-[12.5px] text-ink-default hover:bg-hover hover:text-ink-strong cursor-pointer"
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <span className="text-ink-muted">{item.icon}</span>
                <span className="truncate">{item.label}</span>
              </span>
              <span className="shrink-0 font-mono text-[11px] text-ink-muted">
                {item.hint ?? item.group}
              </span>
            </button>
          ))
        )}
      </div>
    </DialogShell>
  );
}
