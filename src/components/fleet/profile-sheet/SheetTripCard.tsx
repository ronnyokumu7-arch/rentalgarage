// src/components/fleet/profile-sheet/SheetTripCard.tsx
// The car's current trip on the brand card (a soft brand tint in dark mode, where
// the brand gradient turns light and white text would be hard to read): who has it, where to, when it's
// back, and how far into the trip it is.
import { formatDayTime } from "@/lib/format-date";
import { tripProgress } from "@/lib/fleet/profile-sheet";
import { bookingClientName } from "@/lib/vehicle-profile/people";
import type { Booking } from "@/lib/types";

export default function SheetTripCard({ booking }: { booking: Booking }) {
  const p = tripProgress(booking);
  const back = booking.scheduled_return_at ?? booking.end_date;
  return (
    <div className="mt-4 rounded-ui bg-[image:var(--color-primary-gradient)] px-4 py-3.5 text-on-brand dark:border dark:border-primary/30 dark:bg-primary-muted dark:bg-[image:none] dark:text-ink-primary">
      <p className="text-2xs font-semibold uppercase tracking-wider opacity-75">On a trip</p>
      <p className="mt-1 truncate text-base font-semibold">
        {bookingClientName(booking)}
        {booking.destination ? ` · ${booking.destination}` : ""}
      </p>
      <p className="mt-0.5 text-xs opacity-80">Back {formatDayTime(back)}</p>
      <div
        className="mt-3 h-1.5 overflow-hidden rounded-full bg-on-brand/20 dark:bg-primary-muted"
        role="progressbar"
        aria-label="How far into the trip"
        aria-valuenow={p.percent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className="h-full rounded-full bg-on-brand/80 dark:bg-primary" style={{ width: `${p.percent}%` }} />
      </div>
      <div className="mt-1.5 flex justify-between text-2xs opacity-80">
        <span>
          Day {p.day} of {p.days}
        </span>
        <span>
          {p.late
            ? "Late back"
            : p.daysLeft === 0
              ? "Due back today"
              : `${p.daysLeft} day${p.daysLeft === 1 ? "" : "s"} left`}
        </span>
      </div>
    </div>
  );
}
