import React from "react";

export type PageSectionMaxWidth = "640px" | "720px" | "none";

interface PageSectionProps {
  title?: string;
  description?: string;
  maxWidth?: PageSectionMaxWidth;
  actions?: React.ReactNode;
  borderBottom?: boolean;
  className?: string;
  children: React.ReactNode;
}

const MAX_WIDTH_CLASSES: Record<PageSectionMaxWidth, string> = {
  "640px": "mx-auto w-full max-w-[640px]",
  "720px": "mx-auto w-full max-w-[720px]",
  none: "w-full",
};

export function PageSection({
  title,
  description,
  maxWidth = "none",
  actions,
  borderBottom = true,
  className = "",
  children,
}: PageSectionProps) {
  return (
    <section
      className={`px-4 py-3 ${borderBottom ? "border-b border-hairline" : ""} ${className}`}
    >
      <div className={MAX_WIDTH_CLASSES[maxWidth]}>
        {title || description || actions ? (
          <div className="mb-3 flex items-start justify-between gap-3">
            <div className="min-w-0">
              {title ? (
                <h2 className="text-[13px] font-semibold tracking-[-0.005em] text-ink-strong">
                  {title}
                </h2>
              ) : null}
              {description ? (
                <p className="mt-0.5 text-[12px] text-ink-muted">{description}</p>
              ) : null}
            </div>
            {actions ? (
              <div className="flex shrink-0 items-center gap-2">{actions}</div>
            ) : null}
          </div>
        ) : null}
        {children}
      </div>
    </section>
  );
}
