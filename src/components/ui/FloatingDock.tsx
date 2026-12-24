// src/components/ui/FloatingDock.tsx
// The one place floating buttons live. Every screen uses this, so they all sit in
// the same spot and look the same:
// - phones: bottom right, 12px above the "Business Tools" bar (bottom menu 68px + bar 32px);
// - desktop: bottom right corner;
// - they fade away while the pull-up menu is open (see [data-fab-stack] in globals.css).
// Stack several buttons by putting them all in one dock: the main one goes last (lowest).
"use client";

import { forwardRef, type ReactNode } from "react";
import type { Icon } from "@phosphor-icons/react";

const HIDE = { md: "md:hidden", lg: "lg:hidden" } as const;

export function FloatingDock({
  children,
  hiddenFrom,
  className = "",
}: {
  children: ReactNode;
  /** Hide on wider screens where the page shows the same action in its own toolbar. */
  hiddenFrom?: keyof typeof HIDE;
  className?: string;
}) {
  return (
    <div
      data-fab-stack
      className={`pointer-events-none fixed bottom-[112px] right-4 z-[65] flex flex-col items-end gap-3 lg:bottom-8 lg:right-8 [&>*]:pointer-events-auto ${
        hiddenFrom ? HIDE[hiddenFrom] : ""
      } ${className}`}
    >
      {children}
    </div>
  );
}

const LOOK = {
  // The page's main action: solid brand colour.
  primary:
    "h-14 w-14 bg-primary text-on-brand shadow-xl ring-1 ring-on-brand/15 hover:bg-primary-hover active:bg-primary-active",
  // Helpers (switch view, go back): quiet surface.
  secondary:
    "h-12 w-12 border border-surface-border bg-surface text-ink-secondary shadow-lg hover:border-surface-border-strong hover:text-primary",
} as const;

interface FloatingButtonProps {
  icon: Icon;
  /** Read out by screen readers and shown as a tooltip. */
  label: string;
  onClick: () => void;
  variant?: keyof typeof LOOK;
  /** For buttons that open a menu. */
  expanded?: boolean;
  hasMenu?: boolean;
}

export const FloatingButton = forwardRef<HTMLButtonElement, FloatingButtonProps>(function FloatingButton(
  { icon: ButtonIcon, label, onClick, variant = "primary", expanded, hasMenu },
  ref
) {
  return (
    <button
      ref={ref}
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      aria-haspopup={hasMenu ? "menu" : undefined}
      aria-expanded={hasMenu ? !!expanded : undefined}
      className={`flex shrink-0 items-center justify-center rounded-full transition-all duration-200 active:scale-95 ${LOOK[variant]}`}
    >
      <ButtonIcon
        size={variant === "primary" ? 24 : 20}
        weight={variant === "primary" ? "bold" : "regular"}
        aria-hidden="true"
      />
    </button>
  );
});

/** The card a floating button's menu opens in (sits just above the button). Add a width (w-64). */
export const floatingPanel =
  "overflow-hidden rounded-ui border border-surface-border bg-surface py-1 shadow-xl animate-in fade-in slide-in-from-bottom-2 animate-duration-150";

/** One row in a floating menu: a round icon, a title and a short detail. */
export function FloatingMenuRow({ icon: RowIcon, label, detail }: { icon: Icon; label: string; detail?: string }) {
  return (
    <>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-primary">
        <RowIcon size={18} weight="duotone" aria-hidden="true" />
      </span>
      <span className="min-w-0 text-left">
        <span className="block text-sm font-semibold text-ink-primary">{label}</span>
        {detail && <span className="block truncate text-xs text-ink-muted">{detail}</span>}
      </span>
    </>
  );
}

export const floatingMenuItem = "flex w-full items-center gap-3 px-4 py-2.5 transition-colors hover:bg-surface-hover";
