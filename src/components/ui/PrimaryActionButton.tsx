// src/components/ui/PrimaryActionButton.tsx
// The page's main action in a list toolbar ("Generate Invoice", "Invite partner"…): brand gradient, 40px,
// the same height as the search box and filters beside it.
"use client";

import type { ElementType, ReactNode } from "react";

interface PrimaryActionButtonProps {
  onClick: () => void;
  icon?: ElementType;
  children: ReactNode;
  disabled?: boolean;
  /** Stretch to the full width (phone toolbars). */
  fullWidth?: boolean;
  title?: string;
}

export default function PrimaryActionButton({
  onClick,
  icon: Icon,
  children,
  disabled = false,
  fullWidth = false,
  title,
}: PrimaryActionButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`btn-primary h-10 px-4 rounded-ui text-sm font-bold flex items-center justify-center gap-2 shrink-0 cursor-pointer touch-manipulation disabled:opacity-50 disabled:cursor-not-allowed ${
        fullWidth ? "w-full" : ""
      }`}
    >
      {Icon && <Icon size={16} weight="bold" aria-hidden="true" />}
      {children}
    </button>
  );
}
