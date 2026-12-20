import React, { useEffect, useState } from "react";
import { Group, Panel, Separator } from "react-resizable-panels";
import { X } from "lucide-react";
import { Button } from "../ui/Button";

interface AppShellProps {
  header: React.ReactNode;
  sidebar: React.ReactNode;
  inspector?: React.ReactNode;
  bottomDock?: React.ReactNode;
  inspectorSheetOpen?: boolean;
  onInspectorSheetOpenChange?: (open: boolean) => void;
  sidebarSheetOpen?: boolean;
  onSidebarSheetOpenChange?: (open: boolean) => void;
  layoutResetKey?: number;
  children: React.ReactNode;
}

export function useViewportWidth(): number {
  const [width, setWidth] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth : 1320,
  );

  useEffect(() => {
    const onResize = () => setWidth(window.innerWidth);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return width;
}

export function AppShell({
  header,
  sidebar,
  inspector,
  bottomDock,
  inspectorSheetOpen = false,
  onInspectorSheetOpenChange,
  sidebarSheetOpen = false,
  onSidebarSheetOpenChange,
  layoutResetKey = 0,
  children,
}: AppShellProps) {
  const width = useViewportWidth();
  const dockInspector = Boolean(inspector) && width >= 1180;
  const dockSidebar = width >= 1024;

  // Close overlay sheets on Escape
  useEffect(() => {
    if (!inspectorSheetOpen && !sidebarSheetOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (inspectorSheetOpen) onInspectorSheetOpenChange?.(false);
        if (sidebarSheetOpen) onSidebarSheetOpenChange?.(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    inspectorSheetOpen,
    sidebarSheetOpen,
    onInspectorSheetOpenChange,
    onSidebarSheetOpenChange,
  ]);

  return (
    <div className="relative flex h-screen w-screen flex-col overflow-hidden bg-canvas text-ink-default">
      <div className="relative z-20 shrink-0">{header}</div>

      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <Group
          key={`shell-group-${layoutResetKey}-${dockSidebar ? "s" : "ns"}-${dockInspector ? "i" : "ni"}`}
          orientation="horizontal"
          className="h-full w-full"
        >
          {dockSidebar ? (
            <>
              <Panel
                id="strata-sidebar"
                defaultSize="260px"
                minSize="220px"
                maxSize="340px"
                groupResizeBehavior="preserve-pixel-size"
                className="flex min-h-0 flex-col bg-surface"
              >
                {sidebar}
              </Panel>
              <Separator
                aria-label="Resize sidebar"
                className="strata-resize-handle"
              />
            </>
          ) : null}

          <Panel
            id="strata-main"
            minSize="420px"
            className="relative flex min-h-0 min-w-0 flex-col bg-canvas"
          >
            <main className="flex min-h-0 flex-1 flex-col overflow-y-auto scroll-pb-11">
              {children}
            </main>
          </Panel>

          {dockInspector && inspector ? (
            <>
              <Separator
                aria-label="Resize inspector"
                className="strata-resize-handle"
              />
              <Panel
                id="strata-inspector"
                defaultSize="320px"
                minSize="280px"
                maxSize="420px"
                groupResizeBehavior="preserve-pixel-size"
                className="flex min-h-0 flex-col bg-surface"
              >
                {inspector}
              </Panel>
            </>
          ) : null}
        </Group>

        {/* Responsive Sidebar Sheet (< 1024px) */}
        {!dockSidebar && sidebarSheetOpen ? (
          <div className="fixed inset-0 z-30 flex">
            <div
              className="fixed inset-0 bg-backdrop"
              aria-hidden="true"
              onClick={() => onSidebarSheetOpenChange?.(false)}
            />
            <aside
              aria-label="Navigation sidebar"
              className="relative z-30 flex h-full w-[260px] max-w-[85vw] flex-col border-r border-hairline bg-surface shadow-elevated"
            >
              <div className="flex h-10 shrink-0 items-center justify-between border-b border-hairline px-3">
                <span className="text-[12px] font-semibold text-ink-strong">
                  Navigation
                </span>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label="Close navigation sidebar"
                  onClick={() => onSidebarSheetOpenChange?.(false)}
                >
                  <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                </Button>
              </div>
              <div className="min-h-0 flex-1">{sidebar}</div>
            </aside>
          </div>
        ) : null}

        {/* Responsive Inspector Sheet (< 1180px) */}
        {!dockInspector && inspector && inspectorSheetOpen ? (
          <div className="fixed inset-0 z-30 flex justify-end">
            <div
              className="fixed inset-0 bg-backdrop"
              aria-hidden="true"
              onClick={() => onInspectorSheetOpenChange?.(false)}
            />
            <aside
              aria-label="Policy inspector"
              className="relative z-30 flex h-full w-[320px] max-w-[90vw] flex-col border-l border-hairline bg-surface shadow-elevated"
            >
              <div className="flex h-10 shrink-0 items-center justify-between border-b border-hairline px-3">
                <span className="text-[12px] font-semibold text-ink-strong">
                  Inspector
                </span>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label="Close inspector drawer"
                  onClick={() => onInspectorSheetOpenChange?.(false)}
                >
                  <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                </Button>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto">{inspector}</div>
            </aside>
          </div>
        ) : null}
      </div>

      {bottomDock ? (
        <div className="relative z-30 shrink-0">{bottomDock}</div>
      ) : null}
    </div>
  );
}
