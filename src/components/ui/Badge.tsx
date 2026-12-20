import React from "react";

export type BadgeTone =
  | "neutral"
  | "accent"
  | "success"
  | "warning"
  | "danger"
  | "info";

interface BadgeProps {
  tone?: BadgeTone;
  children: React.ReactNode;
  className?: string;
  title?: string;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: "bg-recessed text-ink-muted border border-hairline",
  accent: "bg-accent-subtle text-accent-text border border-hairline",
  success: "bg-success-bg text-success border border-hairline",
  warning: "bg-warning-bg text-warning border border-hairline",
  danger: "bg-danger-bg text-danger border border-hairline",
  info: "bg-info-bg text-info border border-hairline",
};

export function Badge({
  tone = "neutral",
  children,
  className = "",
  title,
}: BadgeProps) {
  return (
    <span
      title={title}
      className={`inline-flex h-5 shrink-0 items-center gap-1 rounded-xs px-1.5 font-mono text-[11px] font-medium leading-none tracking-[0.02em] select-none whitespace-nowrap ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
