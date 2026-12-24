// src/components/ui/Button.tsx
// THE button. Every action in the app should use this (or PrimaryActionButton,
// which wraps it for table toolbars), so all buttons share one look and feel:
//   primary   the main action: brand gradient + glow
//   secondary a second action (Export, Cancel): bordered surface, hover tints brand
//   ghost     a quiet action: no fill until hovered
//   danger    a destructive action: same finish in red
// Sizes: md = 40px (matches search boxes and filters), sm = 32px (dense rows).
// The look lives in globals.css (BUTTONS): hover brightens and the glow grows but
// the button never moves, press sinks in, keyboard focus shows a ring.
"use client";

import { forwardRef, type ButtonHTMLAttributes, type ElementType, type ReactNode } from "react";
import Spinner from "@/components/ui/Spinner";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Phosphor icon shown before the label. */
  icon?: ElementType;
  /** Shown after the label (e.g. a menu caret). */
  trailing?: ReactNode;
  /** Shows a spinner instead of the icon and blocks clicks. */
  loading?: boolean;
  /** true = always full width; "phone" = full width below md, natural width above. */
  fullWidth?: boolean | "phone";
}

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary: "btn-primary",
  secondary: "btn-neutral",
  ghost: "btn-ghost",
  danger: "btn-danger",
};

const SIZE_CLASS: Record<ButtonSize, { box: string; icon: number }> = {
  sm: { box: "h-8 px-3 gap-1.5 text-xs", icon: 14 },
  md: { box: "h-10 px-4 gap-2 text-sm", icon: 16 },
};

export function buttonClass({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className = "",
}: { variant?: ButtonVariant; size?: ButtonSize; fullWidth?: boolean | "phone"; className?: string } = {}): string {
  return [
    "inline-flex items-center justify-center shrink-0 rounded-ui font-bold whitespace-nowrap select-none",
    "cursor-pointer touch-manipulation outline-none",
    VARIANT_CLASS[variant],
    SIZE_CLASS[size].box,
    fullWidth === "phone" ? "w-full md:w-auto" : fullWidth ? "w-full" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = "primary",
    size = "md",
    icon: IconCmp,
    trailing,
    loading = false,
    fullWidth = false,
    disabled,
    className = "",
    type = "button",
    children,
    ...rest
  },
  ref
) {
  const onBrand = variant === "primary" || variant === "danger";
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClass({ variant, size, fullWidth, className })}
      {...rest}
    >
      {loading ? (
        <Spinner size={size === "sm" ? "xs" : "sm"} color={onBrand ? "white" : "muted"} />
      ) : (
        IconCmp && <IconCmp size={SIZE_CLASS[size].icon} weight="bold" aria-hidden="true" />
      )}
      {children}
      {trailing}
    </button>
  );
});

export default Button;
