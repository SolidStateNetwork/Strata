import { Switch } from "@base-ui/react/switch";

interface SwitchControlProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  ariaLabel: string;
  disabled?: boolean;
  id?: string;
}

export function SwitchControl({
  checked,
  onCheckedChange,
  ariaLabel,
  disabled = false,
  id,
}: SwitchControlProps) {
  return (
    <Switch.Root
      id={id}
      checked={checked}
      disabled={disabled}
      aria-label={ariaLabel}
      onCheckedChange={(next) => onCheckedChange(Boolean(next))}
      className={`inline-flex h-5 w-9 shrink-0 items-center rounded-full border p-[2px] cursor-pointer transition-[background-color,border-color] duration-[var(--strata-dur-fast)] ease-[var(--strata-ease-out)] disabled:opacity-45 disabled:cursor-not-allowed ${
        checked
          ? "border-accent bg-accent"
          : "border-border-strong bg-recessed"
      }`}
    >
      <Switch.Thumb
        className={`h-3.5 w-3.5 rounded-full transition-transform duration-[var(--strata-dur-fast)] ease-[var(--strata-ease-out)] ${
          checked
            ? "translate-x-4 bg-on-accent"
            : "translate-x-0 bg-ink-strong"
        }`}
      />
    </Switch.Root>
  );
}
