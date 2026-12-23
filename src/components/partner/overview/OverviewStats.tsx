// src/components/partner/overview/OverviewStats.tsx
// Cars at work and lifetime earnings, beside the payout.
import { CarProfile, Coins } from "@phosphor-icons/react";
import StatTile from "@/components/partner/shared/StatTile";
import { formatDay, money } from "@/lib/partner/format";
import type { PortalSummary } from "@/lib/partner/types";

export default function OverviewStats({ summary }: { summary: PortalSummary }) {
  const { cars_total, cars_on_trip, earned_total, agreement } = summary;
  return (
    <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-1">
      <StatTile
        icon={CarProfile}
        label="Your cars"
        value={String(cars_total)}
        hint={
          cars_total === 0
            ? "None linked yet"
            : cars_on_trip > 0
              ? `${cars_on_trip} on a trip right now`
              : "None on a trip right now"
        }
      />
      <StatTile
        icon={Coins}
        label="Earned in total"
        value={money(earned_total)}
        hint={agreement ? `Since ${formatDay(agreement.starts_on)}` : undefined}
      />
    </div>
  );
}
