import { Checkbox } from "@base-ui/react/checkbox";
import { Check, Minus } from "lucide-react";

interface CheckboxControlProps {
  checked: boolean;
  indeterminate?: boolean;
  onCheckedChange: (checked: boolean) => void;
  ariaLabel: string;
  disabled?: boolean;
  className?: string;
}

export function CheckboxControl({
  checked,
  indeterminate = false,
  onCheckedChange,
  ariaLabel,
  disabled = false,
  className = "",
}: CheckboxControlProps) {
  return (
    <Checkbox.Root
      checked={checked}
      indeterminate={indeterminate}
      disabled={disabled}
      aria-label={ariaLabel}
      onCheckedChange={(next) => onCheckedChange(Boolean(next))}
      onClick={(e) => e.stopPropagation()}
      className={`inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-xs border transition-[background-color,border-color,color] duration-[var(--strata-dur-instant)] ease-[var(--strata-ease-out)] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
        checked || indeterminate
          ? "border-accent bg-accent text-on-accent"
          : "border-border-strong bg-surface text-transparent hover:bg-hover"
      } ${className}`}
    >
      <Checkbox.Indicator
        keepMounted
        className="flex items-center justify-center"
      >
        {indeterminate ? (
          <Minus className="h-2.5 w-2.5" strokeWidth={2.2} aria-hidden="true" />
        ) : checked ? (
          <Check className="h-2.5 w-2.5" strokeWidth={2.2} aria-hidden="true" />
        ) : null}
      </Checkbox.Indicator>
    </Checkbox.Root>
  );
}
