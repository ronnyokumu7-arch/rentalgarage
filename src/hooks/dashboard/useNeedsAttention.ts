// src/hooks/dashboard/useNeedsAttention.ts
"use client";

import { useMemo, useEffect, useCallback, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { refundApi, type OwedRefund } from "@/lib/api/bookingDetail";
import { useAuth } from "@/context/auth-context";
import {
  dashboardQueryKeys,
  useDashboardBookings,
  useDashboardClients,
  useDashboardVehicles,
} from "@/hooks/dashboard/dashboardQueries";
import type { Vehicle, Booking, Client } from "@/lib/types";

/* ──────────────────────────────────────────────────────────────────────
   Public shapes
────────────────────────────────────────────────────────────────────── */

export interface ServiceDueAlert {
  id: number;
  plate_number: string;
  make: string;
  model: string;
  current_mileage: number;
  next_service_km: number | null;
  /** Positive = over by N km, negative = N km remaining */
  delta_km: number;
}

export interface OverdueReturnAlert {
  id: number;
  client_name: string | null;
  client_phone: string | null;
  vehicle_plate: string | null;
  vehicle_name: string | null;
  scheduled_return_at: string;
  overdue_minutes: number;
}

export interface ExpiringDocAlert {
  id: number;
  title: string;
  subtitle: string | null;
  expiry_date: string;
  days_until_expiry: number;
  is_expired: boolean;
}

export interface NeedsAttentionData {
  /** Bookings where money is owed back to the client. */
  refundsOwed: OwedRefund[];
  serviceDue: ServiceDueAlert[];
  overdueReturns: OverdueReturnAlert[];
  expiringClientDls: ExpiringDocAlert[];
  expiringVehicleInsurance: ExpiringDocAlert[];
  totalCount: number;
  loading: boolean;
  refetch: () => Promise<void>;
}

/* ──────────────────────────────────────────────────────────────────────
   Config
────────────────────────────────────────────────────────────────────── */

const REFRESH_COOLDOWN_MS = 2000;
const EXPIRY_WINDOW_DAYS = 7;
const MS_PER_DAY = 86_400_000;

/* ──────────────────────────────────────────────────────────────────────
   Helpers
────────────────────────────────────────────────────────────────────── */

const parseDate = (value: string | null | undefined): Date | null => {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

/**
 * Days from now to the given date. Negative = past.
 * Uses floor of calendar days in UTC so "7 days" reads consistently.
 */
const daysUntil = (date: Date): number => {
  const diff = date.getTime() - Date.now();
  return Math.ceil(diff / MS_PER_DAY);
};

/* ──────────────────────────────────────────────────────────────────────
   Hook
────────────────────────────────────────────────────────────────────── */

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
  // Named by what changes it ("payments", "invoices"), so live updates re-read it.
  const refundsQuery = useQuery({
    queryKey: [
      "dashboard-data",
      identity.userId ?? null,
      identity.tenantId ?? null,
      "refunds-owed",
      "payments",
      "invoices",
    ],
    queryFn: refundApi.owed,
    enabled: Boolean(identity.tenantId),
  });
  const refundsOwed = useMemo(() => refundsQuery.data ?? [], [refundsQuery.data]);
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

  const serviceDue = useMemo(
    () =>
      vehicles
        .filter((v: Vehicle) => {
          if (v.mileage_due) return true;
          if (v.next_service_km === null || v.next_service_km === undefined) return false;
          return v.current_mileage >= v.next_service_km;
        })
        .map((v: Vehicle) => {
          const next = v.next_service_km ?? v.current_mileage;
          return {
            id: v.id,
            plate_number: v.plate_number,
            make: v.make,
            model: v.model,
            current_mileage: v.current_mileage,
            next_service_km: v.next_service_km ?? null,
            delta_km: v.current_mileage - next,
          };
        })
        .sort((a, b) => b.delta_km - a.delta_km),
    [vehicles]
  );

  const overdueReturns = useMemo(() => {
    const nowMs = Date.now();
    return bookings
      .flatMap((b: Booking) => {
        if (b.status !== "active") return [];
        const ret = parseDate(b.scheduled_return_at ?? b.end_date);
        if (!ret || ret.getTime() >= nowMs) return [];
        return [
          {
            id: b.id,
            client_name: b.client_name ?? b.client?.full_name ?? null,
            client_phone: b.client_phone ?? b.client?.phone ?? null,
            vehicle_plate: b.vehicle_plate ?? b.vehicle?.plate_number ?? null,
            vehicle_name: b.vehicle_name ?? (b.vehicle ? `${b.vehicle.make} ${b.vehicle.model}` : null),
            scheduled_return_at: ret.toISOString(),
            overdue_minutes: Math.floor((nowMs - ret.getTime()) / 60_000),
          },
        ];
      })
      .sort((a, b) => b.overdue_minutes - a.overdue_minutes);
  }, [bookings]);

  const expiringClientDls = useMemo(
    () =>
      clients
        .flatMap((c: Client) => {
          if (c.is_archived) return [];
          const dlExpiry = parseDate(c.dl_expiry);
          if (!dlExpiry || daysUntil(dlExpiry) > EXPIRY_WINDOW_DAYS) return [];
          const days = daysUntil(dlExpiry);
          return [
            {
              id: c.id,
              title: c.full_name,
              subtitle: c.phone ?? null,
              expiry_date: dlExpiry.toISOString(),
              days_until_expiry: days,
              is_expired: days < 0,
            },
          ];
        })
        .sort((a, b) => a.days_until_expiry - b.days_until_expiry),
    [clients]
  );

  const expiringVehicleInsurance = useMemo(
    () =>
      vehicles
        .flatMap((v: Vehicle) => {
          const expiry = parseDate(v.insurance_expiry);
          if (!expiry || daysUntil(expiry) > EXPIRY_WINDOW_DAYS) return [];
          const days = daysUntil(expiry);
          return [
            {
              id: v.id,
              title: `${v.make} ${v.model}`,
              subtitle: v.plate_number ?? null,
              expiry_date: expiry.toISOString(),
              days_until_expiry: days,
              is_expired: days < 0,
            },
          ];
        })
        .sort((a, b) => a.days_until_expiry - b.days_until_expiry),
    [vehicles]
  );

  const totalCount =
    refundsOwed.length +
    serviceDue.length +
    overdueReturns.length +
    expiringClientDls.length +
    expiringVehicleInsurance.length;

  return {
    refundsOwed,
    serviceDue,
    overdueReturns,
    expiringClientDls,
    expiringVehicleInsurance,
    totalCount,
    // Only the first load shows a placeholder; quiet re-reads keep the list.
    loading: vehiclesQuery.isPending || bookingsQuery.isPending || clientsQuery.isPending,
    refetch: () => fetchAll(true),
  };
}
