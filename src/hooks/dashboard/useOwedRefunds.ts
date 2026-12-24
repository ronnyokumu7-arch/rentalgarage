// src/hooks/dashboard/useOwedRefunds.ts
// Bookings where money is owed back to the client. Shared by Needs Attention and
// the Bookings page "Refund owed" filter (one cached request).
"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { refundApi } from "@/lib/api/bookingDetail";
import { useAuth } from "@/context/auth-context";

export function useOwedRefunds() {
  const { user } = useAuth();
  // Named by what changes it ("payments", "invoices"), so live updates re-read it.
  const query = useQuery({
    queryKey: ["dashboard-data", user?.id ?? null, user?.tenant_id ?? null, "refunds-owed", "payments", "invoices"],
    queryFn: refundApi.owed,
    enabled: Boolean(user?.tenant_id),
  });
  const refunds = useMemo(() => query.data ?? [], [query.data]);
  return { refunds, loading: query.isPending };
}
