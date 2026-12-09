// src/hooks/dashboard/features/useUpcomingRentalsTab.ts
"use client";

import { useMemo, useCallback } from "react";
import { useAuth } from "@/context/auth-context";
import {
  DASHBOARD_VISIBLE_PAGE_SIZE,
  useDashboardBookings,
} from "@/hooks/dashboard/dashboardQueries";
import type { Booking } from "@/lib/types";

/** Upcoming pending and confirmed bookings from the shared dashboard query. */

export function useUpcomingRentalsTab() {
  const { user } = useAuth();
  const bookingsQuery = useDashboardBookings({
    userId: user?.id,
    tenantId: user?.tenant_id ?? undefined,
  });
  const rentals = useMemo(
    () =>
      (bookingsQuery.data ?? [])
        .slice(0, DASHBOARD_VISIBLE_PAGE_SIZE)
        .filter((b: Booking) => b.status === "pending" || b.status === "confirmed")
        .sort(
          (a, b) =>
            new Date(a.start_date).getTime() - new Date(b.start_date).getTime(),
        ),
    [bookingsQuery.data],
  );
  const refetch = useCallback(async () => {
    await bookingsQuery.refetch();
  }, [bookingsQuery]);

  return { rentals, loading: bookingsQuery.isFetching, refetch };
}
