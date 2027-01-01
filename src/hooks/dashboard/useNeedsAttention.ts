// src/hooks/dashboard/useNeedsAttention.ts
"use client";

import { useMemo, useEffect, useCallback, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { clientsApi } from "@/lib/api/clients";
import { paymentsApi } from "@/lib/api/payments";
import { quotationsApi, type Quotation } from "@/lib/api/invoices";
import type { Payment } from "@/lib/types";
import type { OwedRefund } from "@/lib/api/bookingDetail";
import { useAuth } from "@/context/auth-context";
import {
  dashboardQueryKeys,
  useDashboardBookings,
  useDashboardClients,
  useDashboardVehicles,
} from "@/hooks/dashboard/dashboardQueries";

import {
  acceptedQuotes,
  clientsOverdue,
  insuranceAlerts,
  lateReturns,
  licenceAlerts,
  missedPickups,
  serviceDue as serviceDueRule,
  unconfirmedBookings,
  type ClientOwed,
  type InsuranceAlert,
  type LateReturn,
  type LicenceAlert,
  type MissedPickup,
  type ServiceDue,
} from "@/lib/attention/rules";
import { useOwedRefunds } from "@/hooks/dashboard/useOwedRefunds";

export type { ClientOwed, InsuranceAlert, LateReturn, LicenceAlert, ServiceDue };

/* ──────────────────────────────────────────────────────────────────────
   Public shape (the rules live in lib/attention/rules.ts)
────────────────────────────────────────────────────────────────────── */

export interface NeedsAttentionData {
  /** Bookings where money is owed back to the client. */
  refundsOwed: OwedRefund[];
  serviceDue: ServiceDue[];
  lateReturns: LateReturn[];
  /** Pickups that passed without the trip starting. */
  pickups: MissedPickup[];
  /** Payments clients reported that nobody has confirmed or rejected yet. */
  reports: Payment[];
  /** Quotes a client accepted that nobody has booked yet. */
  quotes: Quotation[];
  /** Unconfirmed bookings whose pickup passed (the car is free for others). */
  unconfirmed: MissedPickup[];
  /** Clients with money past its due date. */
  owed: ClientOwed[];
  licences: LicenceAlert[];
  insurance: InsuranceAlert[];
  totalCount: number;
  loading: boolean;
  refetch: () => Promise<void>;
}

const REFRESH_COOLDOWN_MS = 2000;

export function useNeedsAttention(): NeedsAttentionData {
  const { user } = useAuth();
  const identity = useMemo(
    () => ({
      userId: user?.id,
      tenantId: user?.tenant_id ?? undefined,
    }),
    [user?.id, user?.tenant_id]
  );
  const queryClient = useQueryClient();
  const vehiclesQuery = useDashboardVehicles(identity);
  const bookingsQuery = useDashboardBookings(identity);
  const clientsQuery = useDashboardClients(identity);
  const vehicles = useMemo(() => vehiclesQuery.data ?? [], [vehiclesQuery.data]);
  const bookings = useMemo(() => bookingsQuery.data ?? [], [bookingsQuery.data]);
  const clients = useMemo(() => clientsQuery.data ?? [], [clientsQuery.data]);
  const { refunds: refundsOwed } = useOwedRefunds();
  // Keys name what changes them ("payments", "invoices"), so live updates re-read them.
  const reportsQuery = useQuery({
    queryKey: ["dashboard-data", identity.userId ?? null, identity.tenantId ?? null, "payment-reports", "payments"],
    queryFn: () => paymentsApi.list({ status: "pending", page_size: 200 }),
    enabled: Boolean(identity.tenantId),
  });
  // Same key as the Clients page's Owes money filter: one cached request.
  const owingQuery = useQuery({
    queryKey: ["clients-owing", identity.tenantId, "invoices"],
    queryFn: () => clientsApi.owing(),
    enabled: Boolean(identity.tenantId),
  });
  // "quotations" in the key: live changes (a client accepting) re-read it.
  const quotesQuery = useQuery({
    queryKey: ["dashboard-data", identity.userId ?? null, identity.tenantId ?? null, "quotations"],
    queryFn: () => quotationsApi.list(),
    enabled: Boolean(identity.tenantId),
  });
  const lastFetchAt = useRef<number>(0);
  const inFlight = useRef<boolean>(false);

  const fetchAll = useCallback(
    async (force = false) => {
      const now = Date.now();
      if (!force && now - lastFetchAt.current < REFRESH_COOLDOWN_MS) return;
      if (inFlight.current) return;

      inFlight.current = true;
      try {
        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: dashboardQueryKeys.vehicles(identity),
            exact: true,
          }),
          queryClient.invalidateQueries({
            queryKey: dashboardQueryKeys.bookings(identity),
            exact: true,
          }),
          queryClient.invalidateQueries({
            queryKey: dashboardQueryKeys.clients(identity),
            exact: true,
          }),
        ]);
        lastFetchAt.current = Date.now();
      } finally {
        inFlight.current = false;
      }
    },
    [identity, queryClient]
  );

  // Shared queries load on mount; this cooldown covers later focus/event refreshes.
  useEffect(() => {
    lastFetchAt.current = Date.now();
  }, []);

  // Live changes and returning to the tab refresh these shared queries
  // through React Query (see components/live/LiveSync).

  // ✅ Cross-tab / modal-driven refresh + network reconnect
  useEffect(() => {
    const handle = () => fetchAll();
    const handleForce = () => fetchAll(true);

    window.addEventListener("booking:created", handle);
    window.addEventListener("booking:updated", handle);
    window.addEventListener("vehicle:updated", handle);
    window.addEventListener("client:updated", handle);
    window.addEventListener("online", handleForce);

    return () => {
      window.removeEventListener("booking:created", handle);
      window.removeEventListener("booking:updated", handle);
      window.removeEventListener("vehicle:updated", handle);
      window.removeEventListener("client:updated", handle);
      window.removeEventListener("online", handleForce);
    };
  }, [fetchAll]);

  const serviceDue = useMemo(() => serviceDueRule(vehicles), [vehicles]);
  const late = useMemo(() => lateReturns(bookings), [bookings]);
  const pickups = useMemo(() => missedPickups(bookings), [bookings]);
  const unconfirmed = useMemo(() => unconfirmedBookings(bookings), [bookings]);
  const reports = useMemo(() => reportsQuery.data ?? [], [reportsQuery.data]);
  const quotes = useMemo(() => acceptedQuotes(quotesQuery.data ?? []), [quotesQuery.data]);
  const owed = useMemo(() => clientsOverdue(owingQuery.data ?? [], clients), [owingQuery.data, clients]);
  const licences = useMemo(() => licenceAlerts(clients, bookings), [clients, bookings]);
  const insurance = useMemo(() => insuranceAlerts(vehicles), [vehicles]);

  const totalCount =
    refundsOwed.length +
    serviceDue.length +
    late.length +
    pickups.length +
    reports.length +
    quotes.length +
    unconfirmed.length +
    owed.length +
    licences.length +
    insurance.length;

  return {
    refundsOwed,
    serviceDue,
    lateReturns: late,
    pickups,
    reports,
    quotes,
    unconfirmed,
    owed,
    licences,
    insurance,
    totalCount,
    // Only the first load shows a placeholder; quiet re-reads keep the list.
    loading: vehiclesQuery.isPending || bookingsQuery.isPending || clientsQuery.isPending,
    refetch: () => fetchAll(true),
  };
}
