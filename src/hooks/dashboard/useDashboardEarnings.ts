// src/hooks/dashboard/useDashboardEarnings.ts
// The Dashboard's money cards, counted on the server with the same rule as
// Financials: deposits are held for the client, not earned, and every payment
// counts (not just the first page of them).
"use client";

import { useQuery } from "@tanstack/react-query";
import apiClient from "@/lib/api-client";
import type { DashboardIdentity } from "@/hooks/dashboard/dashboardQueries";

type Amount = number | string;

export interface DashboardEarnings {
  this_week: Amount;
  last_week_so_far: Amount;
  this_month: Amount;
  last_month_so_far: Amount;
  this_year: Amount;
  last_year_so_far: Amount;
  waiting_to_be_paid: Amount;
}

/** Key names "financials" so live updates for payments and invoices refresh it. */
export const dashboardEarningsKey = ({ userId, tenantId }: DashboardIdentity) =>
  ["dashboard-data", userId ?? null, tenantId ?? null, "financials", "earnings"] as const;

export function useDashboardEarnings(identity: DashboardIdentity) {
  return useQuery({
    queryKey: dashboardEarningsKey(identity),
    queryFn: async () =>
      (await apiClient.get<DashboardEarnings>("/financials/dashboard-earnings", { skipToast: true })).data,
    enabled: identity.userId !== undefined && identity.tenantId !== undefined,
    retry: false,
  });
}
