import { useEffect, useRef } from "react";
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";
import { Button } from "./Button";

export type ToastTone = "info" | "success" | "warning" | "danger";

export interface ToastMessage {
  id: string;
  message: string;
  tone: ToastTone;
  undoLabel?: string;
  onUndo?: () => void;
}

interface ToastItemProps {
  toast: ToastMessage;
  onDismiss: (id: string) => void;
}

const AUTO_DISMISS_MS = 4000;

function ToastIcon({ tone }: { tone: ToastTone }) {
  switch (tone) {
    case "success":
      return <CheckCircle2 className="h-4 w-4 shrink-0 text-success" strokeWidth={1.5} aria-hidden="true" />;
    case "warning":
      return <AlertTriangle className="h-4 w-4 shrink-0 text-warning" strokeWidth={1.5} aria-hidden="true" />;
    case "danger":
      return <XCircle className="h-4 w-4 shrink-0 text-danger" strokeWidth={1.5} aria-hidden="true" />;
    default:
      return <Info className="h-4 w-4 shrink-0 text-info" strokeWidth={1.5} aria-hidden="true" />;
  }
}

function ToastCard({ toast, onDismiss }: ToastItemProps) {
  const timerRef = useRef<number | null>(null);
  const pausedRef = useRef(false);

  useEffect(() => {
    const startTimer = () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        if (!pausedRef.current) {
          onDismiss(toast.id);
        }
      }, AUTO_DISMISS_MS);
    };

    startTimer();
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, [toast.id, onDismiss]);

  const handlePause = () => {
    pausedRef.current = true;
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const handleResume = () => {
    pausedRef.current = false;
    timerRef.current = window.setTimeout(() => {
      onDismiss(toast.id);
    }, AUTO_DISMISS_MS);
  };

  return (
    <div
      role="status"
      onMouseEnter={handlePause}
      onMouseLeave={handleResume}
      onFocus={handlePause}
      onBlur={handleResume}
      className="flex w-[360px] max-w-[calc(100vw-32px)] items-center gap-2.5 rounded-panel border border-border-strong bg-elevated px-3 py-2.5 shadow-elevated text-ink-default"
    >
      <ToastIcon tone={toast.tone} />
      <p className="min-w-0 flex-1 text-[12px] leading-[1.4] text-ink-strong">
        {toast.message}
      </p>
      {toast.onUndo ? (
        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            toast.onUndo?.();
            onDismiss(toast.id);
          }}
        >
          {toast.undoLabel ?? "Undo"}
        </Button>
      ) : null}
      <Button
        size="icon"
        variant="ghost"
        aria-label="Dismiss notification"
        onClick={() => onDismiss(toast.id)}
      >
        <X className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
      </Button>
    </div>
  );
}

interface ToastRegionProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastRegion({ toasts, onDismiss }: ToastRegionProps) {
  if (toasts.length === 0) return null;
  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="fixed bottom-11 right-4 z-[60] flex flex-col gap-2"
    >
      {toasts.map((toast) => (
        <ToastCard key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
}
