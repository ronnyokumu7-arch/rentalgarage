// src/components/client-portal/profile/OwnTripsCard.tsx
// The client's current or next trip, then their latest bookings.
import Link from "next/link";
import { ArrowRight, CarProfile, ClockCounterClockwise } from "@phosphor-icons/react";
import { format } from "date-fns";
import PortalCard from "@/components/partner/shared/PortalCard";
import StatusBadge from "@/components/ui/StatusBadge";
import type { PortalBooking } from "@/lib/api/clients";
import type { OwnTrips } from "@/lib/client-portal/ownProfile";
import { BOOKING_STATUS, statusOf } from "@/lib/status";

function dates(b: PortalBooking) {
  const start = new Date(b.start_date);
  const end = new Date(b.end_date);
  const sameYear = start.getFullYear() === end.getFullYear();
  return `${format(start, sameYear ? "d MMM" : "d MMM yyyy")} – ${format(end, "d MMM yyyy")}`;
}

function Highlight({ booking, title }: { booking: PortalBooking; title: string }) {
  return (
    <Link
      href={`/client/bookings/${booking.id}`}
      className="flex items-center justify-between gap-4 rounded-ui border border-primary/30 bg-primary-subtle p-4 transition-colors hover:border-primary"
    >
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-ui bg-primary text-on-brand">
          <CarProfile size={20} weight="bold" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">{title}</p>
          <p className="truncate text-sm font-semibold text-ink-primary">{booking.vehicle_name || "Your car"}</p>
          <p className="text-sm text-ink-muted">{dates(booking)}</p>
        </div>
      </div>
      <ArrowRight size={18} weight="bold" aria-hidden="true" className="shrink-0 text-primary" />
    </Link>
  );
}

export default function OwnTripsCard({ trips, loading }: { trips: OwnTrips | null; loading: boolean }) {
  const highlight = trips?.current ?? trips?.next ?? null;
  return (
    <div id="trips" className="scroll-mt-24">
      <PortalCard
        icon={ClockCounterClockwise}
        title="Your trips"
        description="Your latest bookings. Open one for its contract and invoice."
        action={
          <Link href="/client/bookings" className="text-sm font-semibold text-primary hover:underline">
            See all
          </Link>
        }
      >
        {loading ? (
          <div className="h-24 animate-pulse rounded-ui bg-surface-sunken" aria-label="Loading trips" />
        ) : !trips || !trips.recent.length ? (
          <p className="text-sm text-ink-muted">No trips yet. Your bookings will show up here.</p>
        ) : (
          <div className="space-y-4">
            {highlight && <Highlight booking={highlight} title={trips.current ? "On the road now" : "Next trip"} />}
            <ul className="divide-y divide-surface-border">
              {trips.recent.map((b) => (
                <li key={b.id}>
                  <Link
                    href={`/client/bookings/${b.id}`}
                    className="flex items-center justify-between gap-3 py-3 hover:text-primary"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink-primary">
                        {b.vehicle_name || "Car to be assigned"}
                      </p>
                      <p className="text-xs text-ink-muted">
                        {dates(b)}
                        {b.booking_number ? ` · ${b.booking_number}` : ""}
                      </p>
                    </div>
                    <StatusBadge {...statusOf(BOOKING_STATUS, b.status)} size="sm" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </PortalCard>
    </div>
  );
}
