import React from "react";
import { AlertCircle, FolderOpen } from "lucide-react";
import { Button } from "../ui/Button";

export type DataViewStatus = "loading" | "empty" | "error" | "populated";

interface DataStateBoundaryProps {
  status: DataViewStatus;
  skeleton?: React.ReactNode;
  empty?: React.ReactNode;
  emptyTitle?: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  error?: string | null;
  errorCode?: string;
  onRetry?: () => void;
  children: React.ReactNode;
}

export function DefaultSkeletonRows({
  count = 6,
  rowHeightClass = "h-7",
}: {
  count?: number;
  rowHeightClass?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5" aria-busy="true" aria-label="Loading content">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className={`${rowHeightClass} w-full rounded-xs bg-recessed border border-hairline`}
        />
      ))}
    </div>
  );
}

export function DataStateBoundary({
  status,
  skeleton,
  empty,
  emptyTitle = "No items available.",
  emptyActionLabel,
  onEmptyAction,
  error,
  errorCode,
  onRetry,
  children,
}: DataStateBoundaryProps) {
  if (status === "loading") {
    return <>{skeleton ?? <DefaultSkeletonRows />}</>;
  }

  if (status === "error") {
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-3 rounded-control border border-hairline border-l-[3px] border-l-danger bg-danger-bg px-3.5 py-2.5 text-ink-strong"
      >
        <div className="flex min-w-0 items-start gap-2.5">
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-danger"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <div className="min-w-0">
            {errorCode ? (
              <span className="mr-2 font-mono text-[11px] font-medium text-danger">
                {errorCode}
              </span>
            ) : null}
            <span className="text-[12px] text-ink-strong">
              {error ?? "Unable to load data from the Strata engine."}
            </span>
          </div>
        </div>
        {onRetry ? (
          <Button size="sm" variant="secondary" onClick={onRetry}>
            Retry
          </Button>
        ) : null}
      </div>
    );
  }

  if (status === "empty") {
    if (empty) {
      return <>{empty}</>;
    }
    return (
      <div className="flex flex-col items-center justify-center rounded-panel border border-hairline bg-surface px-6 py-10 text-center">
        <FolderOpen
          className="h-5 w-5 text-ink-muted"
          strokeWidth={1.5}
          aria-hidden="true"
        />
        <p className="mt-2.5 max-w-[360px] text-[13px] text-ink-muted">
          {emptyTitle}
        </p>
        {emptyActionLabel && onEmptyAction ? (
          <Button
            size="md"
            variant="primary"
            className="mt-4"
            onClick={onEmptyAction}
          >
            {emptyActionLabel}
          </Button>
        ) : null}
      </div>
    );
  }

  return <>{children}</>;
}
