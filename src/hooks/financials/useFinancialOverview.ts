import { useState, useEffect, useCallback } from "react";
import apiClient from "@/lib/api-client";
import type { ActivityLog } from "@/lib/api/activityLogs";
import { useLiveRefresh } from "@/hooks/useLiveRefresh";

// =====================================================
// 1. TYPE DEFINITIONS
// =====================================================

export interface MonthlyRevenueItem {
  month: string;
  amount: number;
}

export interface RevenueOverview {
  avg_monthly_revenue: number;
  total_revenue: number;
  total_pending: number;
  monthly_trend: MonthlyRevenueItem[];
}

export interface InvoiceStatusSummary {
  paid_count: number;
  pending_count: number;
  overdue_count: number;
  paid_percentage: number;
  pending_percentage: number;
  overdue_percentage: number;
  collection_rate: number;
}

export interface ContractHealth {
  signed_count: number;
  draft_count: number;
  sent_count: number;
  signed_percentage: number;
  draft_percentage: number;
  sent_percentage: number;
  total_active: number;
}

export type ActivityItem = ActivityLog;

export interface FinancialOverviewData {
  revenue_overview: RevenueOverview;
  invoice_status: InvoiceStatusSummary;
  contract_health: ContractHealth;
  /** Sent by the API but not used: the Recent Activity widget loads its own. */
  recent_activity?: unknown[];
}

// =====================================================
// 2. CUSTOM HOOK
// =====================================================

export function useFinancialOverview() {
  const [data, setData] = useState<FinancialOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // ✅ FIX: Added 'silent' parameter. Background polls skip loading state and error clearing.
  const fetchData = useCallback(async (silent = false) => {
    if (!silent) {
      setLoading(true);
      setError(null);
    }
    try {
      // ✅ 1. Fetch main financial overview
      const response = await apiClient.get<FinancialOverviewData>("/financials/overview", { skipToast: true });
      const overviewData = response.data;

      // Recent activity is loaded by the Recent Activity widget itself.
      setData(overviewData);
    } catch (err: any) {
      console.error("Failed to fetch financial overview:", err);
      // Only update error state on manual fetches to prevent clearing valid errors during background polls
      if (!silent) {
        setError(err.response?.data?.detail || "Failed to load dashboard data");
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, []);

  // Initial load (LOUD)
  useEffect(() => {
    fetchData(false);
  }, [fetchData]);

  // Quiet re-read whenever money or bookings change.
  useLiveRefresh(fetchData, true, ["invoices", "payments", "bookings", "activity"]);

  return {
    data,
    loading,
    error,
    refetch: () => fetchData(true), // After an action: re-read quietly (no spinner, list and scroll stay).
    retry: () => fetchData(false), // Error screen "Try again": full load, clears the error
  };
}
