// src/components/partner-money/TransactionList.tsx
// Money entries as a list: each trip's daily earnings fold into one expandable row.
"use client";

import { useMemo } from "react";
import { groupTransactions } from "@/lib/agency-partners/transactions";
import type { MoneyEntry } from "@/lib/agency-partners/types";
import TransactionRow from "./TransactionRow";
import TripEarningsRow from "./TripEarningsRow";

interface Props {
  entries: MoneyEntry[];
  plateFor: (vehicleId: number | null) => string | null;
  /** Show which cycle a payout or deduction counts toward. */
  showCycle: boolean;
  /** At most this many rows (trips count once). */
  limit?: number;
  /** Agency only. */
  onReverse?: (entry: MoneyEntry) => void;
}

export default function TransactionList({ entries, plateFor, showCycle, limit, onReverse }: Props) {
  const items = useMemo(() => {
    const all = groupTransactions(entries);
    return limit ? all.slice(0, limit) : all;
  }, [entries, limit]);

  return (
    <ul className="divide-y divide-surface-border">
      {items.map((item) =>
        item.kind === "trip" ? (
          <TripEarningsRow key={item.key} group={item} plate={plateFor(item.vehicleId)} onReverse={onReverse} />
        ) : (
          <TransactionRow
            key={item.key}
            entry={item.entry}
            plate={plateFor(item.entry.vehicle_id)}
            showCycle={showCycle}
            onReverse={onReverse}
          />
        ),
      )}
    </ul>
  );
}
