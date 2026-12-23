// src/components/vehicle-profile/VehicleKeyNumbers.tsx
// Four numbers an agency checks first: money this month, time on hire, trips, what's next.
import type { Icon } from "@phosphor-icons/react";
import { CalendarBlank, CheckCircle, Coins, Timer } from "@phosphor-icons/react";
import { format } from "date-fns";
import { formatMoney } from "@/lib/fleet/constants";
import type { TripNumbers } from "@/lib/vehicle-profile/trips";

function Tile({
  icon: TileIcon,
  label,
  value,
  hint,
  children,
}: {
  icon: Icon;
  label: string;
  value: string;
  hint: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="min-w-0 rounded-ui border border-surface-border bg-surface p-4 shadow-card sm:p-5">
      <div className="flex items-center gap-2 text-ink-muted">
        <span className="flex h-8 w-8 items-center justify-center rounded-ui bg-primary-subtle text-primary">
          <TileIcon size={18} weight="bold" aria-hidden="true" />
        </span>
        <span className="text-xs font-semibold uppercase tracking-wider">{label}</span>
      </div>
      <p className="mt-3 truncate text-xl font-bold text-ink-primary sm:text-2xl">{value}</p>
      {children}
      <p className="mt-1 truncate text-xs text-ink-muted">{hint}</p>
    </div>
  );
}

export default function VehicleKeyNumbers({ numbers }: { numbers: TripNumbers }) {
  const next = numbers.nextBooking;
  const pct = Math.round((numbers.daysOnHire30 / 30) * 100);
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      <Tile
        icon={Coins}
        label="This month"
        value={formatMoney(numbers.bookedThisMonth)}
        hint="Bookings that start this month"
      />
      <Tile
        icon={Timer}
        label="On hire"
        value={`${numbers.daysOnHire30} of 30 days`}
        hint={`${pct}% of the last 30 days`}
      >
        <progress
          value={numbers.daysOnHire30}
          max={30}
          aria-label="Days on hire in the last 30"
          className="mt-2 block h-1.5 w-full appearance-none overflow-hidden rounded-full bg-surface-sunken [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-surface-sunken [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-primary"
        />
      </Tile>
      <Tile icon={CheckCircle} label="Trips" value={String(numbers.completedTrips)} hint="Completed so far" />
      <Tile
        icon={CalendarBlank}
        label="Next booking"
        value={next ? format(new Date(next.start_date), "d MMM") : "None yet"}
        hint={next ? format(new Date(next.start_date), "EEEE, HH:mm") : "Nothing booked ahead"}
      />
    </div>
  );
}
