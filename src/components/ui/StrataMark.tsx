interface StrataMarkProps {
  className?: string;
}

/**
 * Geometric stacked-strata brand mark: three crisp beveled horizontal planes
 * with an accent middle seam. Strictly monochrome + semantic accent token.
 */
export function StrataMark({ className = "h-5 w-5" }: StrataMarkProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M3.5 7.25L12 3L20.5 7.25L12 11.5L3.5 7.25Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M3.5 12L12 16.25L20.5 12"
        stroke="var(--strata-accent-indicator)"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M3.5 16.75L12 21L20.5 16.75"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
