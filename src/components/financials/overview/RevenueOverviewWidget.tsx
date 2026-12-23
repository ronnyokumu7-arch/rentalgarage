// src/components/financials/overview/RevenueOverviewWidget.tsx
"use client";

import {
  TrendUp as TrendingUp,
  TrendDown as TrendingDown,
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
  Sparkle as Sparkles,
  Clock,
  ChartBar,
} from "@phosphor-icons/react/ssr";
import type { RevenueOverview } from "@/hooks/financials/useFinancialOverview";
import StatusBadge from "@/components/ui/StatusBadge";
import SectionCard from "@/components/ui/SectionCard";
import { TOOLTIP_INVERSE, TooltipArrow } from "@/components/ui/Tooltip";

interface Props {
  data: RevenueOverview;
}

export default function RevenueOverviewWidget({ data }: Props) {
  const maxAmount = Math.max(...data.monthly_trend.map((m) => m.amount), 1);

  // ✅ Smart formatting: removes .00 for whole numbers, keeps 2 decimals for cents
  const formatCurrency = (amount: number) => {
    const rounded = Math.round(amount * 100) / 100;
    if (rounded === Math.floor(rounded)) {
      return `KES ${rounded.toLocaleString()}`;
    } else {
      return `KES ${rounded.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }
  };

  // Calculate month-over-month change
  const getTrend = () => {
    const trend = data.monthly_trend;
    if (trend.length < 2) return { change: 0, positive: true };
    const last = trend[trend.length - 1].amount;
    const prev = trend[trend.length - 2].amount;
    if (prev === 0) return { change: 0, positive: true };
    const change = ((last - prev) / prev) * 100;
    return { change: Math.abs(change), positive: change >= 0 };
  };

  const trend = getTrend();

  return (
    <SectionCard
      title="Revenue Overview"
      subtitle="Monthly performance & trends"
      icon={Wallet}
      actions={
        trend.change > 0 ? (
          <StatusBadge
            label={`${trend.change.toFixed(1)}%`}
            tone={trend.positive ? "success" : "danger"}
            icon={trend.positive ? ArrowUpRight : ArrowDownRight}
            size="sm"
          />
        ) : undefined
      }
    >
      <div className="space-y-4">
        {/* Row 1: Total Revenue - Premium Hero Card */}
        <div className="relative bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-primary)]/5 to-transparent rounded-ui p-4 border border-[var(--color-primary)]/20 overflow-hidden">
          {/* Decorative elements */}
          <div className="absolute top-0 right-0 w-40 h-40 bg-[var(--color-primary)]/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-[var(--color-primary)]/5 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-[var(--color-primary)]/5 rounded-full blur-3xl" />

          <div className="relative">
            <div className="flex items-center justify-between mb-1.5">
              <p className="text-2xs font-bold uppercase tracking-wider text-[var(--color-ink-muted)]">Total Revenue</p>
              <div className="flex items-center gap-1">
                <Sparkles size={12} className="text-[var(--color-primary)] opacity-60" aria-hidden="true" />
                <span className="text-3xs font-medium text-[var(--color-ink-muted)] uppercase tracking-wider">
                  Lifetime
                </span>
              </div>
            </div>
            <p className="text-3xl font-extrabold text-[var(--color-ink)] tabular-nums tracking-tight">
              {formatCurrency(data.total_revenue)}
            </p>
            <div className="flex items-center gap-3 mt-2">
              <span className="text-2xs font-medium text-[var(--color-ink-muted)]">Lifetime earnings</span>
              <span className="w-px h-3 bg-[var(--color-surface-border)]" />
              <div
                className={`flex items-center gap-1 text-2xs font-bold ${
                  trend.positive ? "text-success-text" : "text-danger-text"
                }`}
              >
                {trend.positive ? (
                  <TrendingUp size={12} aria-hidden="true" />
                ) : (
                  <TrendingDown size={12} aria-hidden="true" />
                )}
                {trend.positive ? "+" : ""}
                {trend.change.toFixed(1)}% vs last month
              </div>
            </div>
          </div>
        </div>

        {/* Row 2: Two-column stats with improved visual hierarchy */}
        <div className="grid grid-cols-2 gap-3">
          {/* Avg Monthly */}
          <div className="bg-[var(--color-surface-hover)]/30 rounded-ui p-3.5 border border-[var(--color-surface-border)] transition-[border-color,background-color] duration-200 hover:border-[var(--color-primary)]/20 hover:bg-[var(--color-surface-hover)]/50">
            <div className="flex items-center justify-between mb-1">
              <p className="text-3xs font-bold uppercase tracking-wider text-[var(--color-ink-muted)]">Avg. Monthly</p>
              <TrendingUp size={14} className="text-success-text" aria-hidden="true" />
            </div>
            <p className="text-base font-extrabold text-[var(--color-ink)] tabular-nums">
              {formatCurrency(data.avg_monthly_revenue)}
            </p>
            <div className="flex items-center gap-1 mt-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-success-text" />
              <span className="text-3xs font-medium text-success-text">Stable</span>
            </div>
          </div>

          {/* Pending */}
          <div className="bg-[var(--color-surface-hover)]/30 rounded-ui p-3.5 border border-[var(--color-surface-border)] transition-[border-color,background-color] duration-200 hover:border-warning-border hover:bg-[var(--color-surface-hover)]/50">
            <div className="flex items-center justify-between mb-1">
              <p className="text-3xs font-bold uppercase tracking-wider text-[var(--color-ink-muted)]">Pending</p>
              <Clock size={14} className="text-warning-text" aria-hidden="true" />
            </div>
            <p className="text-base font-extrabold text-warning-text tabular-nums">
              {formatCurrency(data.total_pending)}
            </p>
            <div className="flex items-center gap-1 mt-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-warning-text" />
              <span className="text-3xs font-medium text-[var(--color-ink-muted)]">Awaiting collection</span>
            </div>
          </div>
        </div>

        {/* Bar chart */}
        <div className="bg-[var(--color-surface-hover)]/20 rounded-ui p-4 border border-[var(--color-surface-border)]">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-[var(--color-primary)]" />
              <p className="text-3xs font-bold uppercase tracking-wider text-[var(--color-ink-muted)]">Monthly Trend</p>
            </div>
            {data.monthly_trend.length > 0 && (
              <span className="text-3xs font-medium text-[var(--color-ink-muted)] bg-[var(--color-surface-hover)] px-2 py-0.5 rounded-full border border-[var(--color-surface-border)]">
                Last {data.monthly_trend.length} {data.monthly_trend.length === 1 ? "month" : "months"}
              </span>
            )}
          </div>

          {data.monthly_trend.length === 0 && (
            <div className="h-32 flex flex-col items-center justify-center text-center">
              <ChartBar size={22} className="text-ink-subtle mb-2" aria-hidden="true" />
              <p className="text-sm font-semibold text-ink-primary">No monthly revenue yet</p>
              <p className="text-xs text-ink-muted mt-0.5">Paid invoices will build this chart month by month.</p>
            </div>
          )}

          <div
            className={`h-32 items-end justify-between gap-1.5 ${data.monthly_trend.length === 0 ? "hidden" : "flex"}`}
          >
            {data.monthly_trend.map((item, index) => {
              const heightPercent = (item.amount / maxAmount) * 100;
              const isLast = index === data.monthly_trend.length - 1;
              const isSecondLast = index === data.monthly_trend.length - 2;

              return (
                <div key={item.month} className="flex-1 flex flex-col items-center gap-1.5 group">
                  <div className="w-full relative flex items-end h-20">
                    {/* Bar with gradient and hover effects */}
                    <div
                      className={`w-full rounded-t-ui transition-all duration-500 origin-bottom ${
                        isLast
                          ? "bg-gradient-to-t from-[var(--color-primary)] to-[var(--color-primary)]/70 shadow-lg shadow-[var(--color-primary)]/20"
                          : isSecondLast
                            ? "bg-[var(--color-primary)]/30 group-hover:bg-[var(--color-primary)]/50"
                            : "bg-[var(--color-primary)]/20 group-hover:bg-[var(--color-primary)]/30"
                      }`}
                      style={{
                        height: `${Math.max(heightPercent, 4)}%`,
                        transition: "height 0.8s cubic-bezier(0.16, 1, 0.3, 1)",
                      }}
                    />
                    {/* Tooltip on hover */}
                    <div className="absolute -top-7 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none">
                      <span className={`relative block text-3xs font-bold px-1.5 py-0.5 whitespace-nowrap ${TOOLTIP_INVERSE}`}>
                        {formatCurrency(item.amount)}
                        <TooltipArrow side="top" />
                      </span>
                    </div>
                    {/* Pulse dot on last bar */}
                    {isLast && (
                      <div className="absolute -top-1 right-0 w-1.5 h-1.5 rounded-full bg-[var(--color-primary)] animate-pulse" />
                    )}
                  </div>
                  <span
                    className={`text-3xs font-medium transition-colors ${
                      isLast
                        ? "text-[var(--color-primary)] font-bold"
                        : "text-[var(--color-ink-muted)] group-hover:text-[var(--color-ink)]"
                    }`}
                  >
                    {item.month}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </SectionCard>
  );
}
