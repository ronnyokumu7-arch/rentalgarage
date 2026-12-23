// src/components/vehicle-profile/VehicleAvailabilityCard.tsx
// The next 30 days at a glance: free, booked, or held by a pending booking.
import { CalendarDots } from "@phosphor-icons/react";
import { format, isSameDay } from "date-fns";
import PortalCard from "@/components/partner/shared/PortalCard";
import { bookingClientName } from "@/lib/vehicle-profile/people";
import type { AvailabilityDay, DayState } from "@/lib/vehicle-profile/trips";

const CELL: Record<DayState, string> = {
  free: "border-surface-border bg-surface-sunken text-ink-secondary",
  booked: "border-primary bg-primary text-on-brand",
  pending: "border-warning-border bg-warning-bg text-warning-text",
};
const WORD: Record<DayState, string> = { free: "Free", booked: "Booked", pending: "Pending booking" };

export default function VehicleAvailabilityCard({ days }: { days: AvailabilityDay[] }) {
  const free = days.filter((d) => d.state === "free").length;
  const today = new Date();
  return (
    <PortalCard
      icon={CalendarDots}
      title="Next 30 days"
      description={`${free} free day${free === 1 ? "" : "s"} ahead.`}
    >
      <ol className="grid grid-cols-7 gap-1.5 sm:grid-cols-10" aria-label="Availability for the next 30 days">
        {days.map((d) => {
          const label = `${format(d.date, "EEEE d MMMM")}: ${WORD[d.state]}${d.booking ? `, ${bookingClientName(d.booking)}` : ""}`;
          return (
            <li
              key={d.date.toISOString()}
              title={label}
              aria-label={label}
              className={`flex aspect-square flex-col items-center justify-center rounded-ui border text-center ${CELL[d.state]} ${
                isSameDay(d.date, today) ? "ring-2 ring-primary ring-offset-2 ring-offset-surface" : ""
              }`}
            >
              <span className="text-xs font-medium uppercase leading-none opacity-80">{format(d.date, "EEEEE")}</span>
              <span className="mt-0.5 text-sm font-bold leading-none">{format(d.date, "d")}</span>
            </li>
          );
        })}
      </ol>
      <ul className="mt-4 flex flex-wrap gap-4 text-xs text-ink-muted">
        {(Object.keys(WORD) as DayState[]).map((s) => (
          <li key={s} className="flex items-center gap-1.5">
            <span aria-hidden="true" className={`h-3 w-3 rounded-ui border ${CELL[s]}`} /> {WORD[s]}
          </li>
        ))}
      </ul>
    </PortalCard>
  );
}
