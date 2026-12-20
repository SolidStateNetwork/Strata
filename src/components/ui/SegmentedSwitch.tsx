import React from "react";
import { RadioGroup } from "@base-ui/react/radio-group";
import { Radio } from "@base-ui/react/radio";

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: React.ReactNode;
  title?: string;
}

interface SegmentedSwitchProps<T extends string> {
  value: T;
  onValueChange: (value: T) => void;
  options: SegmentedOption<T>[];
  ariaLabel: string;
  className?: string;
}

export function SegmentedSwitch<T extends string>({
  value,
  onValueChange,
  options,
  ariaLabel,
  className = "",
}: SegmentedSwitchProps<T>) {
  return (
    <RadioGroup
      aria-label={ariaLabel}
      value={value}
      onValueChange={(next) => {
        if (typeof next === "string") {
          onValueChange(next as T);
        }
      }}
      className={`inline-flex h-8 items-center gap-0.5 rounded-control border border-hairline bg-recessed p-[2px] select-none ${className}`}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <Radio.Root
            key={opt.value}
            value={opt.value}
            title={opt.title}
            className={`inline-flex h-[26px] items-center gap-1.5 rounded-xs px-2.5 text-[12px] font-medium whitespace-nowrap cursor-pointer transition-[background-color,color,border-color] duration-[var(--strata-dur-fast)] ease-[var(--strata-ease-out)] border ${
              active
                ? "bg-elevated border-border-strong text-ink-strong"
                : "bg-transparent border-transparent text-ink-muted hover:text-ink-strong hover:bg-hover"
            }`}
          >
            {active ? (
              <span
                className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent-indicator"
                aria-hidden="true"
              />
            ) : null}
            {opt.icon ? (
              <span className="inline-flex shrink-0 items-center" aria-hidden="true">
                {opt.icon}
              </span>
            ) : null}
            <span>{opt.label}</span>
          </Radio.Root>
        );
      })}
    </RadioGroup>
  );
}
