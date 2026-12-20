import React from "react";
import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";

export type DialogMaxWidth = "460px" | "560px" | "680px";

interface DialogShellProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  maxWidth?: DialogMaxWidth;
  headerActions?: React.ReactNode;
  footer?: React.ReactNode;
  disableBackdropDismiss?: boolean;
  hideHeader?: boolean;
  children: React.ReactNode;
}

const WIDTH_CLASSES: Record<DialogMaxWidth, string> = {
  "460px": "max-w-[460px]",
  "560px": "max-w-[560px]",
  "680px": "max-w-[680px]",
};

export function DialogShell({
  open,
  onOpenChange,
  title,
  description,
  maxWidth = "460px",
  headerActions,
  footer,
  disableBackdropDismiss = false,
  hideHeader = false,
  children,
}: DialogShellProps) {
  return (
    <Dialog.Root
      open={open}
      onOpenChange={onOpenChange}
      disablePointerDismissal={disableBackdropDismiss}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-backdrop transition-opacity duration-[var(--strata-dur-base)] ease-[var(--strata-ease-out)]" />
        <Dialog.Popup
          className={`fixed left-1/2 top-1/2 z-40 w-[calc(100vw-32px)] -translate-x-1/2 -translate-y-1/2 rounded-panel border border-hairline bg-elevated shadow-elevated text-ink-default overflow-hidden transition-[opacity,transform] duration-[var(--strata-dur-base)] ease-[var(--strata-ease-out)] ${WIDTH_CLASSES[maxWidth]}`}
        >
          {hideHeader ? (
            <>
              <Dialog.Title className="sr-only">{title}</Dialog.Title>
              {description ? (
                <Dialog.Description className="sr-only">
                  {description}
                </Dialog.Description>
              ) : null}
            </>
          ) : (
            <div className="flex items-start justify-between gap-3 border-b border-hairline bg-surface px-4 py-3">
              <div className="min-w-0">
                <Dialog.Title className="text-[15px] font-semibold tracking-[-0.015em] text-ink-strong">
                  {title}
                </Dialog.Title>
                {description ? (
                  <Dialog.Description className="mt-0.5 text-[12px] text-ink-muted">
                    {description}
                  </Dialog.Description>
                ) : null}
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                {headerActions}
                <Dialog.Close
                  aria-label="Close dialog"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-control text-ink-muted hover:bg-hover hover:text-ink-strong cursor-pointer"
                >
                  <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                </Dialog.Close>
              </div>
            </div>
          )}

          <div className={hideHeader ? "" : "p-4"}>{children}</div>

          {footer ? (
            <div className="flex items-center justify-end gap-2 border-t border-hairline bg-surface px-4 py-3">
              {footer}
            </div>
          ) : null}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
