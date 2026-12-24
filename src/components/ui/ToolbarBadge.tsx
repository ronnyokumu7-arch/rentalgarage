// src/components/ui/ToolbarBadge.tsx
// A count in a list toolbar that filters the table: "Active 12", "Pending 6".
// Same bordered look as the partners "Contract wording" button; the tone colours the
// dot and number, and the whole badge fills with its tone while its filter is on.
// Click it to filter; click it again (or the X) to show everything.
"use client";

import type { Icon } from "@phosphor-icons/react";
import { X } from "@phosphor-icons/react/ssr";
import type { StatusTone } from "@/lib/status";
import { LABEL_DOT, LABEL_PILL, LABEL_TEXT } from "./labelStyle";

interface ToolbarBadgeProps {
  label: string;
  value: string | number;
  tone?: StatusTone;
  icon?: Icon;
  /** On when its filter is the table's filter. */
  active?: boolean;
  /** Leave out for a badge that only shows a number. */
  onClick?: () => void;
}

const BASE =
  "inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-ui border px-3 text-sm font-semibold transition-colors";
const RESTING = "border-surface-border text-ink-secondary";

export default function ToolbarBadge({
  label,
  value,
  tone = "neutral",
  icon: Icon,
  active = false,
  onClick,
}: ToolbarBadgeProps) {
  const look = active ? LABEL_PILL[tone] : RESTING;
  const content = (
    <>
      {Icon ? (
        <Icon size={16} weight="bold" aria-hidden="true" />
      ) : (
        <span className={`size-2 flex-shrink-0 rounded-full ${LABEL_DOT[tone]}`} aria-hidden="true" />
      )}
      <span>{label}</span>
      <span className={active ? "" : LABEL_TEXT[tone]}>{value}</span>
      {active && onClick && <X size={12} weight="bold" className="opacity-70" aria-hidden="true" />}
    </>
  );

  if (!onClick) {
    return <div className={`${BASE} ${look}`}>{content}</div>;
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`${BASE} ${look} ${
        active ? "hover:brightness-95 dark:hover:brightness-110" : "hover:bg-surface-hover hover:text-ink"
      } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30`}
    >
      {content}
    </button>
  );
}
