// src/components/ui/StatCard.tsx
// One number that matters, with what it means. The calm look every screen
// shares: white card, a soft tinted icon square, the label in sentence case,
// the number large, and one line underneath (a trend, a note, or a link).
// No coloured stripes and no solid gradient icons: colour is kept for
// meaning (green up, red down, amber "needs you").
"use client";

import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, CaretRight } from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";

export type StatTone = "brand" | "warning";

const ICON_TONE: Record<StatTone, string> = {
  brand: "bg-primary-muted text-primary-text",
  warning: "bg-warning-bg text-warning-text",
};

export interface StatCardProps {
  label: string;
  value: string;
  icon: Icon;
  /** A short note under the number, shown when there is no trend. */
  note?: string;
  trend?: { value: string; positive: boolean };
  /** What the trend compares with ("vs last week"). */
  trendLabel?: string;
  /** Makes the whole card a link; `linkLabel` is the words at the bottom. */
  href?: string;
  linkLabel?: string;
  tone?: StatTone;
  /** "lg" for the one number the screen leads with. */
  size?: "md" | "lg";
}

export default function StatCard({
  label,
  value,
  icon: StatIcon,
  note,
  trend,
  trendLabel,
  href,
  linkLabel,
  tone = "brand",
  size = "md",
}: StatCardProps) {
  const large = size === "lg";

  const body = (
    <div className="flex h-full flex-col gap-3 p-5">
      <div className="flex items-center gap-2.5">
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-ui ${ICON_TONE[tone]}`}>
          <StatIcon size={16} aria-hidden="true" />
        </span>
        <p className="truncate text-xs font-medium text-ink-muted">{label}</p>
      </div>

      <p
        className={`truncate font-display font-bold tracking-tight text-ink-primary ${large ? "text-3xl" : "text-2xl"}`}
      >
        {value}
      </p>

      <div className="mt-auto flex min-h-4 items-center justify-between gap-2 text-xs">
        {trend ? (
          <span className="flex min-w-0 items-center gap-1">
            <span
              className={`flex shrink-0 items-center gap-0.5 font-semibold ${
                trend.positive ? "text-success-text" : "text-danger-text"
              }`}
            >
              {trend.positive ? (
                <ArrowUpRight size={12} weight="bold" aria-hidden="true" />
              ) : (
                <ArrowDownRight size={12} weight="bold" aria-hidden="true" />
              )}
              {trend.value}
            </span>
            {trendLabel && <span className="truncate text-ink-subtle">{trendLabel}</span>}
          </span>
        ) : (
          note && <span className="truncate text-ink-subtle">{note}</span>
        )}
        {href && linkLabel && (
          <span className="flex shrink-0 items-center gap-0.5 font-semibold text-primary-text transition-transform group-hover:translate-x-0.5">
            {linkLabel}
            <CaretRight size={12} weight="bold" aria-hidden="true" />
          </span>
        )}
      </div>
    </div>
  );

  const frame =
    "block h-full rounded-ui border border-surface-border bg-surface shadow-card transition-[box-shadow,border-color] duration-200";

  if (href) {
    return (
      <Link
        href={href}
        className={`${frame} group hover:border-primary/30 hover:shadow-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30`}
      >
        {body}
      </Link>
    );
  }
  return <div className={frame}>{body}</div>;
}
