// src/components/client-profile/ClientTripsCard.tsx
// Every rental this client has had: car, dates, status and amount. Opens the booking.
"use client";

import { useState } from "react";
import Link from "next/link";
import { CaretRight, ClockCounterClockwise } from "@phosphor-icons/react";
import { format } from "date-fns";
import PortalCard from "@/components/partner/shared/PortalCard";
import StatusBadge from "@/components/ui/StatusBadge";
import { formatMoney, formatPlate } from "@/lib/fleet/constants";
import { BOOKING_STATUS, statusOf } from "@/lib/status";
import { bookingAmount } from "@/lib/vehicle-profile/trips";
import type { Booking } from "@/lib/types";

function dates(b: Booking) {
  const s = new Date(b.start_date);
  const e = new Date(b.actual_return_at ?? b.end_date);
  if (s.getFullYear() !== e.getFullYear()) return `${format(s, "d MMM yyyy")} – ${format(e, "d MMM yyyy")}`;
  if (s.getMonth() !== e.getMonth()) return `${format(s, "d MMM")} – ${format(e, "d MMM yyyy")}`;
  return `${format(s, "d")}–${format(e, "d MMM yyyy")}`;
}

const carName = (b: Booking) => b.vehicle_name || (b.vehicle ? `${b.vehicle.make} ${b.vehicle.model}` : "Car");

export default function ClientTripsCard({ bookings }: { bookings: Booking[] | null }) {
  const [all, setAll] = useState(false);
  const sorted = [...(bookings ?? [])].sort(
    (a, b) => new Date(b.start_date).getTime() - new Date(a.start_date).getTime()
  );
  const shown = all ? sorted : sorted.slice(0, 6);

  return (
    <PortalCard
      icon={ClockCounterClockwise}
      title="Rental history"
      description={
        sorted.length
          ? `${sorted.length} booking${sorted.length === 1 ? "" : "s"}, newest first.`
          : "Every booking for this client shows up here."
      }
      footer={
        sorted.length > 6 ? (
          <button
            type="button"
            onClick={() => setAll((v) => !v)}
            className="text-sm font-semibold text-primary hover:underline"
          >
            {all ? "Show fewer" : `Show all ${sorted.length}`}
          </button>
        ) : undefined
      }
    >
      {bookings === null ? (
        <p className="text-sm text-ink-subtle">Loading bookings...</p>
      ) : shown.length === 0 ? (
        <p className="text-sm text-ink-muted">No bookings yet.</p>
      ) : (
        <ul className="-mx-2 divide-y divide-surface-border">
          {shown.map((b) => (
            <li key={b.id}>
              <Link
                href={`/dashboard/bookings/${b.id}`}
                className="group flex items-center gap-3 rounded-ui px-2 py-3 transition-colors hover:bg-surface-hover"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink-primary">
                    {carName(b)}
                    {b.vehicle_plate && (
                      <span className="ml-2 font-mono text-xs font-medium text-ink-subtle">
                        {formatPlate(b.vehicle_plate)}
                      </span>
                    )}
                  </p>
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
          ))}
        </ul>
      )}
    </PortalCard>
  );
}
