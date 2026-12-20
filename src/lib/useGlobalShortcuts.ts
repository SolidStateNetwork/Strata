import { useEffect } from "react";
import { useStrataStore } from "../stores/useStrataStore";

export function useGlobalShortcuts() {
  const activeRoute = useStrataStore((s) => s.activeRoute);
  const selectedRemoteId = useStrataStore((s) => s.selectedRemoteId);
  const previousRemoteId = useStrataStore((s) => s.previousRemoteId);
  const commandPaletteOpen = useStrataStore((s) => s.commandPaletteOpen);
  const setCommandPaletteOpen = useStrataStore((s) => s.setCommandPaletteOpen);
  const setRemoteMode = useStrataStore((s) => s.setRemoteMode);
  const navigate = useStrataStore((s) => s.navigate);
  const pushToast = useStrataStore((s) => s.pushToast);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandPaletteOpen(!commandPaletteOpen);
        return;
      }

      if (e.altKey && e.key === "ArrowLeft" && activeRoute !== "files") {
        e.preventDefault();
        navigate("files", { remoteId: previousRemoteId || selectedRemoteId });
        return;
      }

      if (inInput) return;

      if ((e.ctrlKey || e.metaKey) && selectedRemoteId && activeRoute === "files") {
        if (e.key === "1") {
          e.preventDefault();
          setRemoteMode(selectedRemoteId, "stream");
          pushToast({ tone: "info", message: "Switched mode to Stream Mount." });
        } else if (e.key === "2") {
          e.preventDefault();
          setRemoteMode(selectedRemoteId, "hybrid");
          pushToast({ tone: "info", message: "Switched mode to Hybrid Smart Pinning." });
        } else if (e.key === "3") {
          e.preventDefault();
          setRemoteMode(selectedRemoteId, "mirror");
          pushToast({ tone: "info", message: "Switched mode to Full Offline Mirror." });
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    activeRoute,
    commandPaletteOpen,
    navigate,
    previousRemoteId,
    pushToast,
    selectedRemoteId,
    setCommandPaletteOpen,
    setRemoteMode,
  ]);
}
