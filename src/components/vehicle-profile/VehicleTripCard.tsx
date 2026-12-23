// src/components/vehicle-profile/VehicleTripCard.tsx
// Where the car is now: on a trip (and when it's back), or its next booking.
import Link from "next/link";
import { ArrowRight, MapPin, NavigationArrow } from "@phosphor-icons/react";
import { format, formatDistanceToNowStrict } from "date-fns";
import PortalCard from "@/components/partner/shared/PortalCard";
import StatusBadge from "@/components/ui/StatusBadge";
import { bookingClientName } from "@/lib/vehicle-profile/people";
import type { TripNumbers } from "@/lib/vehicle-profile/trips";
import type { Booking } from "@/lib/types";

const when = (d: string) => format(new Date(d), "EEE d MMM, HH:mm");

function Trip({ booking, now }: { booking: Booking; now: boolean }) {
  const back = new Date(booking.scheduled_return_at ?? booking.end_date);
  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">{now ? "With" : "Booked by"}</p>
          <p className="truncate text-lg font-bold text-ink-primary">{bookingClientName(booking)}</p>
        </div>
        <StatusBadge
          tone="brand"
          size="md"
          dot={false}
          className="shrink-0"
          label={
            now
              ? `Back ${formatDistanceToNowStrict(back, { addSuffix: true })}`
              : `Starts ${formatDistanceToNowStrict(new Date(booking.start_date), { addSuffix: true })}`
          }
        />
      </div>
      <ol className="relative space-y-3 border-l-2 border-surface-border pl-5">
        <li>
          <span
            aria-hidden="true"
            className="absolute -left-[7px] mt-1.5 h-3 w-3 rounded-full border-2 border-surface bg-primary"
          />
          <p className="text-xs text-ink-muted">Out</p>
          <p className="text-sm font-semibold text-ink-primary">{when(booking.pickup_at ?? booking.start_date)}</p>
          {booking.pickup_location && <p className="text-xs text-ink-muted">{booking.pickup_location}</p>}
        </li>
        <li>
          <span
            aria-hidden="true"
            className="absolute -left-[7px] mt-1.5 h-3 w-3 rounded-full border-2 border-surface bg-ink-faint"
          />
          <p className="text-xs text-ink-muted">Back</p>
          <p className="text-sm font-semibold text-ink-primary">
            {when(booking.scheduled_return_at ?? booking.end_date)}
          </p>
          {booking.return_location && <p className="text-xs text-ink-muted">{booking.return_location}</p>}
        </li>
      </ol>
      {booking.destination && (
        <p className="flex items-center gap-1.5 text-sm text-ink-secondary">
          <MapPin size={16} aria-hidden="true" className="text-ink-subtle" /> Going to {booking.destination}
        </p>
      )}
      <Link
        href={`/dashboard/bookings/${booking.id}`}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
      >
        Open booking <ArrowRight size={14} weight="bold" aria-hidden="true" />
      </Link>
    </div>
  );
}

export default function VehicleTripCard({ numbers, bookable }: { numbers: TripNumbers; bookable: boolean }) {
  const { currentTrip, nextBooking } = numbers;
  return (
    <PortalCard
      icon={NavigationArrow}
      title={currentTrip ? "On a trip now" : "Next trip"}
      description={currentTrip ? "Who has the car and when it's due back." : "The next time this car goes out."}
    >
      {currentTrip ? (
        <Trip booking={currentTrip} now />
      ) : nextBooking ? (
        <Trip booking={nextBooking} now={false} />
      ) : (
        <p className="text-sm text-ink-muted">
          {bookable ? "Nothing booked ahead. The car is free to book with New booking above." : "Nothing booked ahead."}
        </p>
      )}
    </PortalCard>
  );
}
