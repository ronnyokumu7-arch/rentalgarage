// src/lib/agency-partners/transactions.ts
// Shapes the transactions list: a trip's daily earnings fold into one row.
import type { MoneyEntry } from "@/lib/agency-partners/types";

export interface TripGroup {
  kind: "trip";
  key: string;
  tripId: number;
  vehicleId: number | null;
  destination: string | null;
  days: MoneyEntry[]; // newest first, as listed
  /** What the trip still earns: reversed days don't count. */
  total: number;
  reversedDays: number;
}

export interface SingleEntry {
  kind: "entry";
  key: string;
  entry: MoneyEntry;
}

export type TransactionItem = TripGroup | SingleEntry;

const isTripDay = (e: MoneyEntry) => e.entry_type === "earning" && !e.reverses_entry_id && e.trip_id !== null;

/** Groups trip days by trip, placed where the trip's newest day appears. Order is otherwise kept. */
export function groupTransactions(entries: MoneyEntry[]): TransactionItem[] {
  const items: TransactionItem[] = [];
  const trips = new Map<number, TripGroup>();
  for (const entry of entries) {
    if (!isTripDay(entry)) {
      items.push({ kind: "entry", key: `e${entry.id}`, entry });
      continue;
    }
    const tripId = entry.trip_id as number;
    let group = trips.get(tripId);
    if (!group) {
      group = {
        kind: "trip",
        key: `t${tripId}`,
        tripId,
        vehicleId: entry.vehicle_id,
        destination: entry.trip_destination,
        days: [],
        total: 0,
        reversedDays: 0,
      };
      trips.set(tripId, group);
      items.push(group);
    }
    group.days.push(entry);
    if (entry.reversed) group.reversedDays += 1;
    else group.total += Number(entry.amount);
  }
  return items;
}

/** The note someone typed, without the "Reversal: " prefix the title already says. */
export function entryNote(entry: MoneyEntry): string {
  return entry.reverses_entry_id ? entry.description.replace(/^Reversal:\s*/, "") : entry.description;
}
