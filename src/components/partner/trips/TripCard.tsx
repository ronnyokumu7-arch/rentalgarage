// src/components/partner/trips/TripCard.tsx
// One trip: where the car went, when, and what it earned the partner.
// A monthly-rate car's trip earns nothing itself: it's covered by the car's monthly pay.
import { ArrowRight, Info, MapPin } from "@phosphor-icons/react";
import StatusBadge from "@/components/ui/StatusBadge";
import PlateBadge from "@/components/partner/shared/PlateBadge";
import { TRIP_STATUS, dueBackText, money, plural, shortDateTime } from "@/lib/partner/format";
import type { PortalTrip } from "@/lib/partner/types";

function When({ trip }: { trip: PortalTrip }) {
  const end = trip.ended_at ?? trip.due_back_at;
  return (
    <p className="flex flex-wrap items-center gap-x-1.5 text-xs text-ink-muted">
      <span>{shortDateTime(trip.started_at)}</span>
      {end && (
        <>
          <ArrowRight size={12} aria-hidden="true" className="text-ink-faint" />
          <span>
            {trip.ended_at ? "" : "due "}
            {shortDateTime(end)}
          </span>
        </>
      )}
    </p>
  );
}

export default function TripCard({ trip }: { trip: PortalTrip }) {
  const status = TRIP_STATUS[trip.status];
  const running = trip.status === "active";
  const due = running ? dueBackText(trip.due_back_at) : null;

  return (
    <li className="min-w-0 rounded-ui border border-surface-border bg-surface p-5 shadow-card">
      <div className="flex items-start gap-4">
        <div
          className={`hidden h-11 w-11 shrink-0 items-center justify-center rounded-ui sm:flex ${
            running ? "bg-success-bg text-success" : "bg-surface-sunken text-ink-subtle"
          }`}
        >
          <MapPin size={20} weight={running ? "fill" : "duotone"} aria-hidden="true" />
        </div>

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate text-base font-semibold text-ink-primary">{trip.destination ?? "Trip"}</p>
            <StatusBadge label={status.label} tone={status.tone} size="sm" pulse={running} />
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
            {trip.plate_number ? (
              <PlateBadge plate={trip.plate_number} />
            ) : (
              <span>A car no longer with this agency</span>
            )}
            {trip.car_name && <span className="truncate">{trip.car_name}</span>}
          </div>
          <When trip={trip} />
        </div>

        <div className="shrink-0 text-right">
          {trip.rate_type === "monthly" ? (
            <>
              <p className="text-sm font-semibold text-ink-primary">Monthly pay</p>
              <p className="mt-0.5 text-xs text-ink-muted">Covered by your monthly pay</p>
            </>
          ) : (
            <>
              <p className="text-base font-bold tabular-nums text-success-text">+{money(trip.earned)}</p>
              <p className="mt-0.5 text-xs text-ink-muted">
                {plural(trip.days_earned, "day")} {running ? "so far" : "paid"}
              </p>
            </>
          )}
          {due && <p className="mt-0.5 text-xs font-semibold text-ink-secondary">{due}</p>}
        </div>
      </div>

      {trip.end_note && (
        <p className="mt-4 flex items-start gap-2 rounded-ui bg-surface-sunken px-3 py-2 text-xs text-ink-secondary">
          <Info size={14} weight="bold" aria-hidden="true" className="mt-0.5 shrink-0 text-info" />
          {trip.end_note}
        </p>
      )}
    </li>
  );
}
