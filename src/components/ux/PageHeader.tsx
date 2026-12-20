import React from "react";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}

export function PageHeader({
  title,
  subtitle,
  badge,
  actions,
  className = "",
}: PageHeaderProps) {
  return (
    <div
      className={`sticky top-0 z-10 flex min-h-12 shrink-0 flex-wrap items-center justify-between gap-3 border-b border-hairline bg-surface px-4 py-2 ${className}`}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <h1 className="truncate text-[16px] font-semibold tracking-[-0.015em] text-ink-strong">
          {title}
        </h1>
        {badge}
        {subtitle ? (
          <span className="hidden truncate text-[12px] text-ink-muted sm:inline">
            {subtitle}
          </span>
        ) : null}
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {actions}
        </div>
      ) : null}
    </div>
  );
}
