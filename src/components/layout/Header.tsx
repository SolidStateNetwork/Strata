import {
  ChevronRight,
  Menu,
  Moon,
  PanelRight,
  Search,
  Sun,
} from "lucide-react";
import { useStrataStore } from "../../stores/useStrataStore";
import { resolveEffectiveMode } from "../../lib/theme";
import { Button } from "../ui/Button";
import { Badge } from "../ui/Badge";

interface HeaderProps {
  showInspectorToggle: boolean;
}

export function Header({ showInspectorToggle }: HeaderProps) {
  const activeRoute = useStrataStore((s) => s.activeRoute);
  const remotes = useStrataStore((s) => s.remotes);
  const selectedRemoteId = useStrataStore((s) => s.selectedRemoteId);
  const themeMode = useStrataStore((s) => s.themeMode);
  const setThemeMode = useStrataStore((s) => s.setThemeMode);
  const setCommandPaletteOpen = useStrataStore((s) => s.setCommandPaletteOpen);
  const inspectorSheetOpen = useStrataStore((s) => s.inspectorSheetOpen);
  const setInspectorSheetOpen = useStrataStore((s) => s.setInspectorSheetOpen);
  const setSidebarSheetOpen = useStrataStore((s) => s.setSidebarSheetOpen);
  const transfersPaused = useStrataStore((s) => s.transfersPaused);
  const capabilities = useStrataStore((s) => s.capabilities);

  const activeRemote = remotes.find((r) => r.id === selectedRemoteId);
  const effectiveMode = resolveEffectiveMode(themeMode);

  const routeLabel =
    activeRoute === "activity"
      ? "Transfers & Activity"
      : activeRoute === "onboarding"
        ? "Add Cloud Remote"
        : activeRoute === "settings"
          ? "System Settings"
          : activeRemote?.name ?? "Explorer";

  const handleToggleTheme = () => {
    setThemeMode(effectiveMode === "dark" ? "light" : "dark");
  };

  return (
    <header className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-hairline bg-surface px-3.5 select-none">
      {/* Left: mobile sidebar toggle + breadcrumb */}
      <div className="flex min-w-0 items-center gap-2">
        <Button
          size="icon"
          variant="ghost"
          className="lg:hidden"
          aria-label="Open navigation sidebar"
          onClick={() => setSidebarSheetOpen(true)}
        >
          <Menu className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
        </Button>

        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-[12.5px]">
          <span className="hidden text-ink-muted sm:inline">Strata</span>
          <ChevronRight
            className="hidden h-3.5 w-3.5 shrink-0 text-ink-muted sm:inline"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <span className="min-w-0 truncate font-medium text-ink-strong">
            {routeLabel}
          </span>
        </nav>
      </div>

      {/* Right: Command Palette trigger, engine badge, theme & inspector */}
      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          aria-label="Open command palette (Ctrl+K)"
          className="inline-flex h-8 items-center gap-2 rounded-control border border-hairline bg-recessed px-2.5 text-[12px] text-ink-muted hover:border-border-strong hover:text-ink-strong cursor-pointer transition-[border-color,color] duration-[var(--strata-dur-instant)]"
        >
          <Search className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
          <span className="hidden sm:inline">Search commands...</span>
          <kbd className="rounded-xs border border-hairline bg-surface px-1.5 py-0.5 font-mono text-[11px] leading-none text-ink-muted">
            Ctrl+K
          </kbd>
        </button>

        <Badge
          tone={
            capabilities?.rcloneAvailable === false
              ? "danger"
              : transfersPaused
                ? "warning"
                : "success"
          }
          className="hidden md:inline-flex"
        >
          {capabilities?.rcloneAvailable === false
            ? "ENGINE ERROR"
            : transfersPaused
              ? "PAUSED"
              : "ENGINE READY"}
        </Badge>

        <Button
          size="icon"
          variant="ghost"
          aria-label={
            effectiveMode === "dark" ? "Switch to light theme" : "Switch to dark theme"
          }
          title={
            effectiveMode === "dark" ? "Switch to light theme" : "Switch to dark theme"
          }
          onClick={handleToggleTheme}
        >
          {effectiveMode === "dark" ? (
            <Sun className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          ) : (
            <Moon className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          )}
        </Button>

        {showInspectorToggle ? (
          <Button
            size="icon"
            variant="ghost"
            aria-label={inspectorSheetOpen ? "Close inspector" : "Open inspector"}
            title="Toggle Inspector"
            onClick={() => setInspectorSheetOpen(!inspectorSheetOpen)}
          >
            <PanelRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          </Button>
        ) : null}
      </div>
    </header>
  );
}
