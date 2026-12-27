// src/components/driver-profile/DriverTripsCard.tsx
// Every booking this driver is on: car, client, dates and status. Opens the booking.
"use client";

import { useState } from "react";
import Link from "next/link";
import { CaretRight, ClockCounterClockwise } from "@phosphor-icons/react";
import { format } from "date-fns";
import PortalCard from "@/components/partner/shared/PortalCard";
import StatusBadge from "@/components/ui/StatusBadge";
import type { DriverTrip } from "@/lib/api/driverProfile";
import { SERVICE_LABEL } from "@/lib/driver-profile/trips";
import { formatPlate } from "@/lib/fleet/constants";
import { BOOKING_STATUS, statusOf } from "@/lib/status";
import PersonName from "@/components/ui/PersonName";

function dates(t: DriverTrip) {
  const s = new Date(t.start_date);
  const e = new Date(t.end_date);
  if (s.getFullYear() !== e.getFullYear()) return `${format(s, "d MMM yyyy")} – ${format(e, "d MMM yyyy")}`;
  if (s.getMonth() !== e.getMonth()) return `${format(s, "d MMM")} – ${format(e, "d MMM yyyy")}`;
  return `${format(s, "d")}–${format(e, "d MMM yyyy")}`;
}

export default function DriverTripsCard({ trips }: { trips: DriverTrip[] | null }) {
  const [all, setAll] = useState(false);
  const list = trips ?? [];
  const shown = all ? list : list.slice(0, 6);

  return (
    <div id="trips" className="scroll-mt-24">
      <PortalCard
        icon={ClockCounterClockwise}
        title="Trips"
        description={
          list.length
            ? `${list.length} booking${list.length === 1 ? "" : "s"}, newest first.`
            : "Bookings they're assigned to show up here."
        }
        footer={
          list.length > 6 ? (
            <button
              type="button"
              onClick={() => setAll((v) => !v)}
              className="text-sm font-semibold text-primary hover:underline"
            >
              {all ? "Show fewer" : `Show all ${list.length}`}
            </button>
          ) : undefined
        }
      >
        {trips === null ? (
          <div className="h-24 animate-pulse rounded-ui bg-surface-sunken" aria-label="Loading trips" />
        ) : shown.length === 0 ? (
          <p className="text-sm text-ink-muted">No trips yet. Assign them to a chauffeur or airport booking.</p>
        ) : (
          <ul className="-mx-2 divide-y divide-surface-border">
            {shown.map((t) => (
              <li key={t.id}>
                <Link
                  href={`/dashboard/bookings/${t.id}`}
                  className="group flex items-center gap-3 rounded-ui px-2 py-3 transition-colors hover:bg-surface-hover"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink-primary">
                      {t.vehicle_name || "Car"}
                      {t.vehicle_plate && (
                        <span className="ml-2 font-mono text-xs font-medium text-ink-subtle">
                          {formatPlate(t.vehicle_plate)}
                        </span>
                      )}
                    </p>
                    <p className="truncate text-xs text-ink-muted">
                      {dates(t)}
                      {t.client_name && (
                        <>
                          {" · "}
                          <PersonName name={t.client_name} />
                        </>
                      )}
                      {SERVICE_LABEL[t.service_type] ? ` · ${SERVICE_LABEL[t.service_type]}` : ""}
                    </p>
                  </div>
                  <span className="shrink-0">
                    <StatusBadge {...statusOf(BOOKING_STATUS, t.status)} size="sm" />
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
    </div>
  );
}
