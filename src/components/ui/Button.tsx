import React from "react";
import { Button as BaseButton } from "@base-ui/react/button";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "danger"
  | "danger-solid"
  | "ghost";
export type ButtonSize = "sm" | "md" | "icon";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-accent text-on-accent border border-transparent hover:bg-accent-hover",
  secondary:
    "bg-surface text-ink-strong border border-border-strong hover:bg-hover",
  danger:
    "bg-surface text-danger border border-danger hover:bg-danger-bg",
  "danger-solid":
    "bg-danger text-canvas border border-transparent hover:opacity-90",
  ghost:
    "bg-transparent text-ink-default border border-transparent hover:bg-hover hover:text-ink-strong",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-7 px-2.5 text-[12px] gap-1.5",
  md: "h-8 px-3 text-[13px] gap-1.5",
  icon: "h-7 w-7 p-0 justify-center",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    { variant = "secondary", size = "md", className = "", type = "button", ...props },
    ref,
  ) {
    return (
      <BaseButton
        ref={ref}
        type={type}
        className={`inline-flex shrink-0 items-center justify-center rounded-control font-medium select-none whitespace-nowrap transition-[background-color,color,border-color,transform] duration-[var(--strata-dur-instant)] ease-[var(--strata-ease-out)] active:scale-[0.98] disabled:opacity-45 disabled:cursor-not-allowed disabled:active:scale-100 cursor-pointer strata-hit-target ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
        {...props}
      />
    );
  },
);
