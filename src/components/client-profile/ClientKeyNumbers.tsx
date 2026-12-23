// src/components/client-profile/ClientKeyNumbers.tsx
// Money and trips at a glance: billed, paid, still owed, and trips.
import { CarProfile, Coins, HandCoins, Receipt } from "@phosphor-icons/react";
import StatTile from "@/components/my-profile/StatTile";
import { formatMoney } from "@/lib/fleet/constants";
import type { ClientSummary } from "@/lib/api/clientProfile";

export default function ClientKeyNumbers({ summary, failed }: { summary: ClientSummary | null; failed?: boolean }) {
  if (!summary && failed) {
    return (
      <div
        role="status"
        className="rounded-ui border border-surface-border bg-surface p-4 text-sm text-ink-muted shadow-card sm:p-5"
      >
        Money and trip totals aren&apos;t available right now. Refresh the page to try again.
      </div>
    );
  }
  if (!summary) {
    return (
      <div
        className="h-28 animate-pulse rounded-ui border border-surface-border bg-surface"
        aria-label="Loading numbers"
      />
    );
  }
  const s = summary;
  const upcoming = s.trips_upcoming + s.trips_active;
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      <StatTile icon={Receipt} label="Billed" value={formatMoney(s.billed)} hint="All invoices so far" />
      <StatTile
        icon={Coins}
        label="Paid"
        value={formatMoney(s.paid)}
        hint={s.billed > 0 ? `${Math.round((s.paid / s.billed) * 100)}% of what was billed` : "Nothing billed yet"}
      />
      <StatTile
        icon={HandCoins}
        label="Still owed"
        value={formatMoney(s.owed)}
        alert={s.overdue > 0}
        hint={
          s.overdue > 0
            ? `${formatMoney(s.overdue)} is overdue`
            : s.open_invoices
              ? `${s.open_invoices} open invoice${s.open_invoices === 1 ? "" : "s"}`
              : "All paid up"
        }
      />
      <StatTile
        icon={CarProfile}
        label="Trips"
        value={String(s.trips_completed)}
        hint={upcoming ? `Completed · ${upcoming} coming up` : "Completed"}
      />
    </div>
  );
}
