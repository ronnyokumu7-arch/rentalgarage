// src/components/dashboard/MobileDashboardCards.tsx
"use client";

import { ArrowDownRight, ArrowUpRight, Money } from "@phosphor-icons/react/ssr";

/* ──────────────────────────────────────────────────────────────────────
   Mobile Hero Earnings — hero number, label, subtitle, trend.
   Props override the defaults so it can display "This Year (YTD)" or
   "Total Revenue" depending on context.
────────────────────────────────────────────────────────────────────── */

interface MobileHeroEarningsProps {
  value: string;
  label?: string;
  subtitle?: string;
  change?: { value: string; positive: boolean };
  changeLabel?: string;
}

export function MobileHeroEarnings({
  value,
  label = "Total Revenue",
  subtitle = "Lifetime earnings",
  change,
  changeLabel = "vs last month",
}: MobileHeroEarningsProps) {
  return (
    <div className="animate-in fade-in slide-up animate-duration-200 pt-1 pb-3">
      <div className="flex items-center gap-2">
        <span className="flex h-6 w-6 items-center justify-center rounded-ui bg-primary-muted text-primary-text">
          <Money size={13} aria-hidden="true" />
        </span>
        <p className="text-xs font-medium text-ink-muted">{label}</p>
      </div>

      <p className="mt-1.5 font-display text-3xl font-bold tracking-tight text-ink-primary">{value}</p>

      <div className="mt-1 flex items-center gap-3">
        {change && (
          <span
            className={`flex items-center gap-0.5 text-xs font-semibold ${
              change.positive ? "text-success-text" : "text-danger-text"
            }`}
          >
            {change.positive ? (
              <ArrowUpRight size={12} weight="bold" aria-hidden="true" />
            ) : (
              <ArrowDownRight size={12} weight="bold" aria-hidden="true" />
            )}
            {change.value}
            <span className="font-normal text-ink-subtle">{changeLabel}</span>
          </span>
        )}
        <p className="truncate text-xs text-ink-subtle">{subtitle}</p>
      </div>
      <div className="mt-3 h-px bg-surface-border/60" />
    </div>
  );
}
