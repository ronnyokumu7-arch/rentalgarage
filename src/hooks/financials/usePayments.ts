import { APP_MESSAGES } from "@/lib/app-messages";
import { useState, useEffect, useMemo, useCallback } from "react";
import toast from "@/lib/notifications";
import { paymentsApi } from "@/lib/api/payments";
import { refundsApi } from "@/lib/api/refunds";
import { byNewest, refundRow, REFUND_ROW_STATUSES, type PaymentRow, type PaymentRowStatus } from "@/lib/payments/rows";
import type { PaymentMethod, PaymentStatus } from "@/lib/types";
import { useLiveRefresh } from "@/hooks/useLiveRefresh";
import { useLoadOnChange } from "@/hooks/useLoadOnChange";
import { useStatusCounts } from "@/hooks/useStatusCounts";

type DateRange =
  | "all"
  | "today"
  | "yesterday"
  | "this_week"
  | "this_month"
  | "last_month"
  | "last_3_months"
  | "last_6_months"
  | "last_year";

const paymentStatusOf = (payment: PaymentRow) => payment.status as string;
const isRefundStatus = (s: PaymentRowStatus | "all"): s is (typeof REFUND_ROW_STATUSES)[number] =>
  (REFUND_ROW_STATUSES as readonly string[]).includes(s);

export function usePayments() {
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [methodFilter, setMethodFilter] = useState<PaymentMethod | "all">("all");
  const [statusFilter, setStatusFilter] = useState<PaymentRowStatus | "all">("all");
  // Which status the rows were fetched for, so the toolbar counts know a full list.
  const [fetchedFor, setFetchedFor] = useState<PaymentRowStatus | "all">("all");
  const [dateFilter, setDateFilter] = useState<DateRange>("all");
  const [currentPage, setCurrentPage] = useState(1);

  const pageSize = 10;

  // ✅ FIX: Added 'silent' parameter. Background polls skip loading state and error toasts.
  const fetchPayments = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const params = {
          page_size: 200,
          ...(statusFilter !== "all" && !isRefundStatus(statusFilter) && { status: statusFilter as PaymentStatus }),
          ...(methodFilter !== "all" && { method: methodFilter }),
        };

        // Money in and money paid back, in one list. A refund filter needs no payments.
        const [data, refunds] = await Promise.all([
          isRefundStatus(statusFilter) ? Promise.resolve([]) : paymentsApi.list(params),
          statusFilter === "all" || isRefundStatus(statusFilter)
            ? refundsApi.list().catch(() => [])
            : Promise.resolve([]),
        ]);
        setPayments([...(data || []), ...refunds.map(refundRow)].sort(byNewest));
        setFetchedFor(statusFilter);
      } catch (error) {
        console.error("Failed to load payments", error);
        // Only show error toasts on manual fetches, not silent background polls
        if (!silent) {
          toast.error(APP_MESSAGES.toastFailedToLoadPayments);
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [statusFilter, methodFilter]
  );

  // Re-reads quietly when payments change anywhere.
  useLiveRefresh(fetchPayments, true, ["payments"]);

  // First load shows loading; filter/search/tab changes reload quietly.
  useLoadOnChange(fetchPayments);

  // ✅ Event listeners (SILENT) - payment events from other tabs/modals
  useEffect(() => {
    const handlePaymentEvent = () => fetchPayments(true);
    window.addEventListener("payment:created", handlePaymentEvent);
    window.addEventListener("payment:updated", handlePaymentEvent);

    return () => {
      window.removeEventListener("payment:created", handlePaymentEvent);
      window.removeEventListener("payment:updated", handlePaymentEvent);
    };
  }, [fetchPayments]);

  // ✅ Date range calculation
  const getDateRange = useMemo(() => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    switch (dateFilter) {
      case "today":
        return { start: today, end: new Date(today.getTime() + 24 * 60 * 60 * 1000) };
      case "yesterday": {
        const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
        return { start: yesterday, end: today };
      }
      case "this_week": {
        const weekStart = new Date(today.getTime() - today.getDay() * 24 * 60 * 60 * 1000);
        return { start: weekStart, end: new Date(weekStart.getTime() + 7 * 24 * 60 * 60 * 1000) };
      }
      case "this_month": {
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);
        return { start: monthStart, end: monthEnd };
      }
      case "last_month": {
        const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 1);
        return { start: lastMonthStart, end: lastMonthEnd };
      }
      case "last_3_months": {
        const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 3, 1);
        return { start: threeMonthsAgo, end: now };
      }
      case "last_6_months": {
        const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 6, 1);
        return { start: sixMonthsAgo, end: now };
      }
      case "last_year": {
        const lastYearStart = new Date(now.getFullYear() - 1, 0, 1);
        const lastYearEnd = new Date(now.getFullYear(), 0, 1);
        return { start: lastYearStart, end: lastYearEnd };
      }
      default:
        return null;
    }
  }, [dateFilter]);

  // ✅ SINGLE SOURCE OF TRUTH: All filtering happens here, exactly once.
  const matchesOtherFilters = useCallback(
    (p: PaymentRow) => {
      if (methodFilter !== "all" && p.method !== methodFilter) return false;
      if (search) {
        const q = search.toLowerCase();
        const hit =
          ((p as any).client_name &&
            String((p as any).client_name)
              .toLowerCase()
              .includes(q)) ||
          (p.reference && p.reference.toLowerCase().includes(q)) ||
          (p.booking_number && p.booking_number.toLowerCase().includes(q)) ||
          (p.invoice_id > 0 && p.invoice_id.toString().includes(q)) ||
          ((p as any).invoice_number &&
            String((p as any).invoice_number)
              .toLowerCase()
              .includes(q));
        if (!hit) return false;
      }
      if (dateFilter !== "all" && getDateRange) {
        const paymentDate = new Date(p.paid_at || p.created_at);
        if (paymentDate < getDateRange.start || paymentDate >= getDateRange.end) return false;
      }
      return true;
    },
    [methodFilter, search, dateFilter, getDateRange]
  );
  const { counts: statusCounts, rowsForAll } = useStatusCounts({
    rows: payments,
    rowsUnfiltered: fetchedFor === "all",
    statusFilter,
    statusOf: paymentStatusOf,
    matches: matchesOtherFilters,
  });

  const filteredPayments = useMemo(() => {
    let result = rowsForAll;

    if (methodFilter !== "all") {
      result = result.filter((p) => p.method === methodFilter);
    }

    if (statusFilter !== "all") {
      result = result.filter((p) => p.status === statusFilter);
    }

    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (p) =>
          ((p as any).client_name &&
            String((p as any).client_name)
              .toLowerCase()
              .includes(q)) ||
          (p.reference && p.reference.toLowerCase().includes(q)) ||
          (p.booking_number && p.booking_number.toLowerCase().includes(q)) ||
          (p.invoice_id > 0 && p.invoice_id.toString().includes(q)) ||
          ((p as any).invoice_number &&
            String((p as any).invoice_number)
              .toLowerCase()
              .includes(q))
      );
    }

    // ✅ Date filtering
    if (dateFilter !== "all" && getDateRange) {
      result = result.filter((p) => {
        const paymentDate = new Date(p.paid_at || p.created_at);
        return paymentDate >= getDateRange.start && paymentDate < getDateRange.end;
      });
    }

    return result;
  }, [rowsForAll, search, methodFilter, statusFilter, dateFilter, getDateRange]);

  // Every filter but status, for the toolbar's status counts.

  // ✅ Desktop pagination slicing
  const totalPages = Math.max(1, Math.ceil(filteredPayments.length / pageSize));
  const paginatedPayments = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredPayments.slice(start, start + pageSize);
  }, [filteredPayments, currentPage, pageSize]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [search, methodFilter, statusFilter, dateFilter]);

  return {
    filteredPayments,
    statusCounts,
    paginatedPayments,
    loading,
    search,
    setSearch,
    methodFilter,
    setMethodFilter,
    statusFilter,
    setStatusFilter,
    dateFilter,
    setDateFilter,
    currentPage,
    setCurrentPage,
    totalPages,
    totalItems: filteredPayments.length,
    refetch: () => fetchPayments(true), // After an action: re-read quietly (no spinner, list and scroll stay).
  };
}
