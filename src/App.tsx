import { lazy, Suspense, useEffect } from "react";
import {
  fetchEngineStatus,
  fetchSystemCapabilities,
  subscribeEngineTelemetry,
} from "./lib/ipc";
import { useGlobalShortcuts } from "./lib/useGlobalShortcuts";
import { useStrataStore } from "./stores/useStrataStore";
import { AppShell, useViewportWidth } from "./components/ux/AppShell";
import { DataStateBoundary, DefaultSkeletonRows } from "./components/ux/DataStateBoundary";
import { Header } from "./components/layout/Header";
import { Sidebar } from "./components/layout/Sidebar";
import { InspectorDrawer } from "./components/layout/InspectorDrawer";
import { TransferHub } from "./components/transfers/TransferHub";
import { CommandPalette } from "./components/overlays/CommandPalette";
import { ConflictModal } from "./components/conflicts/ConflictModal";
import { ToastRegion } from "./components/ui/ToastRegion";
import ExplorerFilesRoute from "./routes/remotes/[remoteId]/files";

const ActivityRoute = lazy(() => import("./routes/activity"));
const OnboardingRoute = lazy(() => import("./routes/onboarding"));
const SettingsRoute = lazy(() => import("./routes/settings"));

export default function App() {
  const activeRoute = useStrataStore((s) => s.activeRoute);
  const remotes = useStrataStore((s) => s.remotes);
  const selectedRemoteId = useStrataStore((s) => s.selectedRemoteId);
  const setCapabilities = useStrataStore((s) => s.setCapabilities);
  const setEngineStatus = useStrataStore((s) => s.setEngineStatus);
  const ingestEngineTelemetry = useStrataStore((s) => s.ingestEngineTelemetry);
  const syncFromLocation = useStrataStore((s) => s.syncFromLocation);
  const inspectorSheetOpen = useStrataStore((s) => s.inspectorSheetOpen);
  const setInspectorSheetOpen = useStrataStore((s) => s.setInspectorSheetOpen);
  const sidebarSheetOpen = useStrataStore((s) => s.sidebarSheetOpen);
  const setSidebarSheetOpen = useStrataStore((s) => s.setSidebarSheetOpen);
  const layoutResetKey = useStrataStore((s) => s.layoutResetKey);
  const toasts = useStrataStore((s) => s.toasts);
  const dismissToast = useStrataStore((s) => s.dismissToast);

  const viewportWidth = useViewportWidth();
  useGlobalShortcuts();

  useEffect(() => {
    fetchSystemCapabilities().then(setCapabilities).catch(() => {
      // Safe fallback handled inside fetchSystemCapabilities
    });
    fetchEngineStatus().then(setEngineStatus).catch(() => {
      // Initial engine status probe stays non-fatal
    });
  }, [setCapabilities, setEngineStatus]);

  useEffect(() => {
    let cancelled = false;
    let unlisten: (() => void) | null = null;
    subscribeEngineTelemetry(ingestEngineTelemetry)
      .then((fn) => {
        if (cancelled) {
          fn();
        } else {
          unlisten = fn;
        }
      })
      .catch(() => {
        // Subscription is a no-op outside Tauri runtime
      });
    return () => {
      cancelled = true;
      if (unlisten) {
        unlisten();
      }
    };
  }, [ingestEngineTelemetry]);

  useEffect(() => {
    const onPopState = () => syncFromLocation();
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [syncFromLocation]);

  const activeRemote =
    remotes.find((r) => r.id === selectedRemoteId) ?? remotes[0] ?? null;

  const showInspector = activeRoute === "files" && Boolean(activeRemote);
  const showInspectorToggle = showInspector && viewportWidth < 1180;

  return (
    <>
      <AppShell
        header={<Header showInspectorToggle={showInspectorToggle} />}
        sidebar={<Sidebar />}
        inspector={
          showInspector && activeRemote ? (
            <InspectorDrawer remote={activeRemote} />
          ) : undefined
        }
        bottomDock={activeRoute === "files" ? <TransferHub /> : undefined}
        inspectorSheetOpen={inspectorSheetOpen}
        onInspectorSheetOpenChange={setInspectorSheetOpen}
        sidebarSheetOpen={sidebarSheetOpen}
        onSidebarSheetOpenChange={setSidebarSheetOpen}
        layoutResetKey={layoutResetKey}
      >
        {activeRoute === "files" ? (
          <ExplorerFilesRoute remote={activeRemote} />
        ) : (
          <Suspense
            fallback={
              <div className="p-4">
                <DataStateBoundary
                  status="loading"
                  skeleton={<DefaultSkeletonRows count={6} />}
                >
                  {null}
                </DataStateBoundary>
              </div>
            }
          >
            {activeRoute === "activity" ? (
              <ActivityRoute />
            ) : activeRoute === "onboarding" ? (
              <OnboardingRoute />
            ) : (
              <SettingsRoute />
            )}
          </Suspense>
        )}
      </AppShell>

      <CommandPalette />
      <ConflictModal />
      <ToastRegion toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
