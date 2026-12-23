// src/components/vehicle-profile/VehicleTripsCard.tsx
// The car's latest trips: who, when, how much. Opens the full booking.
"use client";

import { useState } from "react";
import Link from "next/link";
import { CaretRight, ClockCounterClockwise } from "@phosphor-icons/react";
import { format } from "date-fns";
import PortalCard from "@/components/partner/shared/PortalCard";
import { formatMoney } from "@/lib/fleet/constants";
import { bookingClientName } from "@/lib/vehicle-profile/people";
import StatusBadge from "@/components/ui/StatusBadge";
import { BOOKING_STATUS, statusOf } from "@/lib/status";
import { bookingAmount, recentTrips } from "@/lib/vehicle-profile/trips";
import type { Booking } from "@/lib/types";

function dates(b: Booking) {
  const s = new Date(b.start_date);
  const e = new Date(b.actual_return_at ?? b.end_date);
  if (s.getFullYear() !== e.getFullYear()) return `${format(s, "d MMM yyyy")} – ${format(e, "d MMM yyyy")}`;
  if (s.getMonth() !== e.getMonth()) return `${format(s, "d MMM")} – ${format(e, "d MMM yyyy")}`;
  return `${format(s, "d")}–${format(e, "d MMM yyyy")}`;
}

export default function VehicleTripsCard({ bookings }: { bookings: Booking[] }) {
  const [all, setAll] = useState(false);
  const shown = recentTrips(bookings, all ? bookings.length : 6);
  const total = recentTrips(bookings, bookings.length).length;

  return (
    <PortalCard
      icon={ClockCounterClockwise}
      title="Trips"
      description={
        total ? `${total} booking${total === 1 ? "" : "s"}, newest first.` : "Every booking of this car shows up here."
      }
      footer={
        total > 6 ? (
          <button
            type="button"
            onClick={() => setAll((v) => !v)}
            className="text-sm font-semibold text-primary hover:underline"
          >
            {all ? "Show fewer" : `Show all ${total}`}
          </button>
        ) : undefined
      }
    >
      {shown.length === 0 ? (
        <p className="text-sm text-ink-muted">No trips yet.</p>
      ) : (
        <ul className="-mx-2 divide-y divide-surface-border">
          {shown.map((b) => {
            return (
              <li key={b.id}>
                <Link
                  href={`/dashboard/bookings/${b.id}`}
                  className="group flex items-center gap-3 rounded-ui px-2 py-3 transition-colors hover:bg-surface-hover"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink-primary">{bookingClientName(b)}</p>
                    <p className="text-xs text-ink-muted">{dates(b)}</p>
                  </div>
                  <span className="hidden shrink-0 sm:inline">
                    <StatusBadge {...statusOf(BOOKING_STATUS, b.status)} />
                  </span>
                  <span className="w-28 shrink-0 text-right text-sm font-semibold text-ink-primary">
                    {formatMoney(bookingAmount(b))}
                  </span>
                  <CaretRight
                    size={16}
                    aria-hidden="true"
                    className="shrink-0 text-ink-faint transition-transform group-hover:translate-x-0.5"
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </PortalCard>
  );
}
