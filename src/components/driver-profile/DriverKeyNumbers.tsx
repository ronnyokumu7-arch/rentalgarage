// src/components/driver-profile/DriverKeyNumbers.tsx
// A driver's work at a glance: trips, days driven, this month, and what's next.
import { CalendarBlank, CarProfile, Path, Timer } from "@phosphor-icons/react";
import StatTile from "@/components/my-profile/StatTile";
import { shortDate } from "@/lib/client-profile/format";
import type { DriverTrip } from "@/lib/api/driverProfile";
import { driverTripNumbers } from "@/lib/driver-profile/trips";

export default function DriverKeyNumbers({ trips }: { trips: DriverTrip[] | null }) {
  const n = trips ? driverTripNumbers(trips) : null;
  const wait = "…";
  const next = n?.current ?? n?.next ?? null;
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      <StatTile icon={CarProfile} label="Trips" value={n ? String(n.completed) : wait} hint="Completed so far" />
      <StatTile icon={Timer} label="Days driven" value={n ? String(n.daysDriven) : wait} hint="Across finished trips" />
      <StatTile icon={Path} label="This month" value={n ? String(n.thisMonth) : wait} hint="Trips started this month" />
      <StatTile
        icon={CalendarBlank}
        label={n?.current ? "On a trip" : "Next trip"}
        value={next ? shortDate(n?.current ? next.end_date : next.start_date) : n ? "None" : wait}
        hint={next ? `${n?.current ? "Back" : "Starts"} · ${next.vehicle_name || "Car"}` : "Nothing booked yet"}
      />
    </div>
  );
}
