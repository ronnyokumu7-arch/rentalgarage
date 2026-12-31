// src/hooks/dashboard/useDashboardStats.ts
"use client";

import { useMemo } from "react";
import { useAuth } from "@/context/auth-context";
import { useDashboard } from "@/hooks/useDashboard";
import { useCommission } from "@/hooks/useCommission";
import { useDashboardEarnings } from "@/hooks/dashboard/useDashboardEarnings";

/** Change in percent, or null when there is nothing to compare with. */
function change(now: number, before: number): string | null {
  return before > 0 ? (((now - before) / before) * 100).toFixed(1) : null;
}

export function useDashboardStats() {
  const { user } = useAuth();
  const { loading, stats, alerts, vehicles } = useDashboard();
  const { summary: commission } = useCommission();
  const identity = useMemo(
    () => ({ userId: user?.id, tenantId: user?.tenant_id ?? undefined }),
    [user?.id, user?.tenant_id]
  );
  // Counted on the server (same rule as Financials: deposits are held, not earned).
  const { data: earned } = useDashboardEarnings(identity);
  const money = (value: number | string | undefined) => Math.round(Number(value || 0));

  // ── THIS WEEK (Mon-Sun) ─────────────────────────────────────
  const thisWeekRevenue = money(earned?.this_week);
  const lastWeekRevenue = money(earned?.last_week_so_far);
  /** null: nothing was collected by this day last week. */
  const weekOverWeekPercent = change(thisWeekRevenue, lastWeekRevenue);
  const isWeekGrowth = thisWeekRevenue >= lastWeekRevenue;

  // ── THIS MONTH ──────────────────────────────────────────────
  const mtdRevenue = money(earned?.this_month);
  const lastMonthRevenue = money(earned?.last_month_so_far);
  const monthOverMonthPercent = change(mtdRevenue, lastMonthRevenue);
  const isPositiveGrowth = mtdRevenue >= lastMonthRevenue;

  // ── THIS YEAR ───────────────────────────────────────────────
  const thisYearRevenue = money(earned?.this_year);
  const lastYearSamePeriodRevenue = money(earned?.last_year_so_far);
  const yearOverYearPercent = change(thisYearRevenue, lastYearSamePeriodRevenue) ?? "0.0";
  const isYearGrowth = thisYearRevenue >= lastYearSamePeriodRevenue;

  return {
    loading,
    stats,
    alerts,
    vehicles,
    commission,
    // This Week
    thisWeekRevenue,
    lastWeekRevenue,
    weekOverWeekPercent,
    isWeekGrowth,
    // This Month
    mtdRevenue,
    lastMonthRevenue,
    monthOverMonthPercent,
    isPositiveGrowth,
    // This Year
    thisYearRevenue,
    lastYearSamePeriodRevenue,
    yearOverYearPercent,
    isYearGrowth,
    // Pending: every open invoice, not the first page of them
    pendingPayments: money(earned?.waiting_to_be_paid),
  };
}
