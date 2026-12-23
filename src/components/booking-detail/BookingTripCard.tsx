// src/components/booking-detail/BookingTripCard.tsx
// When and where: pickup, return, how far along the trip is, and any change of dates.
import { MapPin, NavigationArrow } from "@phosphor-icons/react";
import ProfileFact from "@/components/my-profile/ProfileFact";
import PortalCard from "@/components/partner/shared/PortalCard";
import { dateTime, dayCount, pickupAt, returnAt, serviceLabel, tripDays } from "@/lib/booking-detail/format";
import { earlyEndLabel } from "@/lib/bookings/earlyEnd";
import type { Booking } from "@/lib/types";

function progress(booking: Booking): number | null {
  if (booking.status !== "active") return null;
  const start = new Date(pickupAt(booking)).getTime();
  const end = new Date(returnAt(booking)).getTime();
  if (!(end > start)) return null;
  return Math.max(0, Math.min(100, Math.round(((Date.now() - start) / (end - start)) * 100)));
}

const CANCEL_REASON: Record<string, string> = {
  client_cancelled: "The client cancelled",
  agency_cancelled: "Cancelled by the agency",
  no_show: "The client didn't show up",
  expired_unpaid: "Never paid",
};

export default function BookingTripCard({ booking }: { booking: Booking }) {
  const pct = progress(booking);
  const extended =
    booking.original_end_date && booking.original_end_date !== booking.end_date ? booking.original_end_date : null;

  return (
    <div id="booking-trip" className="scroll-mt-24">
      <PortalCard icon={NavigationArrow} title="Trip" description="When and where the car goes out and comes back.">
        {pct !== null && (
          <div className="mb-5">
            <div className="flex justify-between text-xs font-semibold text-ink-muted">
              <span>On the road</span>
              <span>{pct}%</span>
            </div>
            <div
              className="mt-1.5 grid grid-cols-20 gap-0.5"
              role="progressbar"
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Trip progress"
            >
              {Array.from({ length: 20 }, (_, i) => (
                <span
                  key={i}
                  className={`h-2 rounded-full ${i < Math.round(pct / 5) ? "bg-primary" : "bg-surface-sunken"}`}
                />
              ))}
            </div>
          </div>
        )}
        <dl className="divide-y divide-surface-border">
          <ProfileFact label="Pickup" value={dateTime(pickupAt(booking))} />
          <ProfileFact label="Pickup place" value={booking.pickup_location ?? null} />
          <ProfileFact label="Due back" value={dateTime(returnAt(booking))} />
          <ProfileFact label="Return place" value={booking.return_location ?? null} />
          {booking.actual_return_at && <ProfileFact label="Came back" value={dateTime(booking.actual_return_at)} />}
          {typeof booking.pickup_mileage === "number" && (
            <ProfileFact label="Mileage out" value={`${booking.pickup_mileage.toLocaleString()} km`} />
          )}
          {typeof booking.return_mileage === "number" && (
            <ProfileFact
              label="Mileage back"
              value={`${booking.return_mileage.toLocaleString()} km${
                typeof booking.pickup_mileage === "number"
                  ? ` · ${(booking.return_mileage - booking.pickup_mileage).toLocaleString()} km driven`
                  : ""
              }`}
            />
          )}
          {booking.status === "completed" && booking.checked_in_at && (
            <ProfileFact label="Checked in" value={dateTime(booking.checked_in_at)} />
          )}
          <ProfileFact label="Length" value={dayCount(tripDays(booking))} />
          <ProfileFact label="Service" value={serviceLabel(booking.service_type)} />
          {booking.destination && <ProfileFact label="Going to" value={booking.destination} />}
          {extended && <ProfileFact label="First booked to" value={dateTime(extended)} />}
          {booking.early_end_reason && (
            <ProfileFact label="Ended early" value={earlyEndLabel(booking.early_end_reason)} />
          )}
          {booking.status === "cancelled" && (
            <ProfileFact
              label="Cancelled"
              value={`${CANCEL_REASON[booking.cancellation_reason ?? ""] ?? "Cancelled"}${
                booking.cancelled_at ? ` · ${dateTime(booking.cancelled_at)}` : ""
              }`}
            />
          )}
        </dl>
        {!booking.pickup_location && !booking.return_location && (
          <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-muted">
            <MapPin size={14} aria-hidden="true" /> No pickup or return place added. Add them with Edit booking.
          </p>
        )}
      </PortalCard>
    </div>
  );
}
