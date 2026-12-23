// src/hooks/booking-detail/useBookingDetail.ts
// Loads one booking with its overview (contract, money, blockers, history) and
// the car's cover photo. Re-reads quietly when anything about it changes.
"use client";

import { useCallback, useEffect, useState } from "react";
import { useLiveRefresh } from "@/hooks/useLiveRefresh";
import { bookingDetailApi, type BookingOverview } from "@/lib/api/bookingDetail";
import { vehicleProfileApi, type VehiclePhoto } from "@/lib/api/vehicleProfile";
import type { Booking } from "@/lib/types";

const LIVE_KINDS = ["bookings", "invoices", "payments", "contracts", "activity"] as const;

export function useBookingDetail(bookingId: number, paused: boolean) {
  const [booking, setBooking] = useState<Booking | null>(null);
  const [overview, setOverview] = useState<BookingOverview | null>(null);
  const [overviewFailed, setOverviewFailed] = useState(false);
  const [missing, setMissing] = useState(false);
  const [cover, setCover] = useState<VehiclePhoto | null>(null);

  const reload = useCallback(
    async (silent = false) => {
      if (!bookingId || Number.isNaN(bookingId)) {
        setMissing(true);
        return;
      }
      const [b, o] = await Promise.allSettled([
        bookingDetailApi.booking(bookingId),
        bookingDetailApi.overview(bookingId),
      ]);
      if (b.status === "fulfilled") {
        setBooking(b.value);
      } else if (!silent) {
        setMissing(true);
      }
      if (o.status === "fulfilled") {
        setOverview(o.value);
        setOverviewFailed(false);
      } else if (!silent) {
        setOverviewFailed(true);
      }
    },
    [bookingId]
  );

  useEffect(() => {
    void reload();
  }, [reload]);

  const vehicleId = booking?.vehicle_id;
  useEffect(() => {
    if (!vehicleId) return;
    let alive = true;
    vehicleProfileApi
      .photos(vehicleId)
      .then((photos) => alive && setCover(photos.find((p) => p.is_cover) ?? photos[0] ?? null))
      .catch(() => alive && setCover(null));
    return () => {
      alive = false;
    };
  }, [vehicleId]);

  useLiveRefresh(reload, Boolean(booking) && !paused, LIVE_KINDS);

  return { booking, setBooking, overview, overviewFailed, missing, cover, reload };
}
