// src/components/financials/overview/BreakdownRow.tsx
// One status line under a ring (Contract Health, Invoice Status): icon, label, count and share.
"use client";

import type { ElementType, ReactNode } from "react";
import { CaretRight } from "@phosphor-icons/react/ssr";

export type BreakdownTone = "success" | "warning" | "danger" | "info";

/** Row tint, icon chip and number colour per tone (brand status tokens only). */
export const BREAKDOWN_TONE: Record<BreakdownTone, { row: string; chip: string; text: string; stroke: string }> = {
  success: {
    row: "bg-success-bg border-success-border",
    chip: "bg-surface text-success-text",
    text: "text-success-text",
    stroke: "stroke-success-text",
  },
  warning: {
    row: "bg-warning-bg border-warning-border",
    chip: "bg-surface text-warning-text",
    text: "text-warning-text",
    stroke: "stroke-warning-text",
  },
  danger: {
    row: "bg-danger-bg border-danger-border",
    chip: "bg-surface text-danger-text",
    text: "text-danger-text",
    stroke: "stroke-danger-text",
  },
  info: {
    row: "bg-info-bg border-info-border",
    chip: "bg-surface text-info-text",
    text: "text-info-text",
    stroke: "stroke-info-text",
  },
};

interface BreakdownRowProps {
  tone: BreakdownTone;
  icon: ElementType;
  label: string;
  count: number;
  percentage: number;
  /** When given, the row is a button (with a chevron) that opens the matching list. */
  onClick?: () => void;
}

export default function BreakdownRow({ tone, icon: Icon, label, count, percentage, onClick }: BreakdownRowProps) {
  const t = BREAKDOWN_TONE[tone];
  const body = (
    <>
      <span className="flex items-center gap-2.5 min-w-0">
        <span className={`w-7 h-7 rounded-ui flex items-center justify-center flex-shrink-0 ${t.chip}`}>
          <Icon size={15} aria-hidden="true" />
        </span>
        <span className="text-sm font-semibold text-ink-primary truncate">{label}</span>
      </span>
      <span className="flex items-center gap-1.5 flex-shrink-0">
        <span className={`text-base font-bold tabular-nums ${t.text}`}>{count}</span>
        <span className="text-xs font-medium text-ink-muted tabular-nums">{percentage}%</span>
        {onClick && (
          <CaretRight
            size={14}
            className="text-ink-subtle transition-[color,translate] duration-200 group-hover:text-primary group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        )}
      </span>
    </>
  );

  const base = `w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-ui border ${t.row}`;
  if (!onClick) return <div className={base}>{body}</div>;
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group ${base} cursor-pointer text-left transition-[box-shadow,border-color] duration-200 hover:border-primary/30 hover:shadow-[var(--shadow-card-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30`}
    >
      {body}
    </button>
  );
}

/** The closing line under the rows: a short verdict on the left, a total on the right. */
export function BreakdownFooter({ icon, message, total }: { icon: ReactNode; message: string; total: string }) {
  return (
    <div className="mt-5 pt-4 border-t border-surface-border flex items-center justify-between gap-3">
      <span className="flex items-center gap-2 min-w-0 text-xs font-medium text-ink-muted">
        {icon}
        <span className="truncate">{message}</span>
      </span>
      <span className="text-xs font-semibold text-ink-secondary flex-shrink-0 tabular-nums">{total}</span>
    </div>
  );
}
