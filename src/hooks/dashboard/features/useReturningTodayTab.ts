// src/hooks/dashboard/features/useReturningTodayTab.ts
"use client";

import { useMemo, useCallback } from "react";
import { useAuth } from "@/context/auth-context";
import {
  DASHBOARD_VISIBLE_PAGE_SIZE,
  useDashboardBookings,
} from "@/hooks/dashboard/dashboardQueries";
import type { Booking } from "@/lib/types";

/** Active trips due back within 24 hours, from the shared dashboard query. */

const WINDOW_MS = 24 * 60 * 60 * 1000; // 24h

export function useReturningTodayTab() {
  const { user } = useAuth();
  const bookingsQuery = useDashboardBookings({
    userId: user?.id,
    tenantId: user?.tenant_id ?? undefined,
  });
  const returns = useMemo(() => {
    const nowMs = Date.now();
    return (bookingsQuery.data ?? [])
      .slice(0, DASHBOARD_VISIBLE_PAGE_SIZE)
      .filter((booking) => {
        if (booking.status !== "active") return false;
        const returnAt = new Date(
          booking.scheduled_return_at ?? booking.end_date,
        ).getTime();
        return !Number.isNaN(returnAt) && returnAt - nowMs <= WINDOW_MS;
      })
      .sort((a, b) => {
        const aAt = new Date(a.scheduled_return_at ?? a.end_date).getTime();
        const bAt = new Date(b.scheduled_return_at ?? b.end_date).getTime();
        return aAt - bAt;
      });
  }, [bookingsQuery.data]);
  const refetch = useCallback(async () => {
    await bookingsQuery.refetch();
  }, [bookingsQuery]);

  /**
   * ✅ Overdue helper — true when the scheduled return has already passed.
   */
  const isOverdue = useCallback((rental: Booking): boolean => {
    const returnAt = new Date(
      rental.scheduled_return_at ?? rental.end_date
    ).getTime();
    if (Number.isNaN(returnAt)) return false;
    return returnAt < Date.now();
  }, []);

  return { returns, loading: bookingsQuery.isFetching, isOverdue, refetch };
}
