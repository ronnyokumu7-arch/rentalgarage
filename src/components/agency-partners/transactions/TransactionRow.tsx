// src/components/agency-partners/transactions/TransactionRow.tsx
// One payout, deduction or reversal.
"use client";

import type { PartnerDialogs } from "@/hooks/agency-partners/usePartnerDialogs";
import { entrySign, entryTitle, formatDateTime, formatDay } from "@/lib/agency-partners/format";
import { entryNote } from "@/lib/agency-partners/transactions";
import type { LedgerEntry } from "@/lib/agency-partners/types";
import ReverseEntryButton from "./ReverseEntryButton";
import SignedAmount from "./SignedAmount";

interface Props {
  entry: LedgerEntry;
  plate: string | null;
  /** Show which cycle a payout or deduction counts toward (when not already filtered to one). */
  showCycle: boolean;
  dialogs: PartnerDialogs;
}

export default function TransactionRow({ entry, plate, showCycle, dialogs }: Props) {
  const note = entryNote(entry);
  const meta = [
    formatDateTime(entry.created_at),
    plate,
    showCycle && entry.period_date && entry.entry_type !== "earning" ? `cycle from ${formatDay(entry.period_date)}` : null,
    entry.reversed ? "reversed" : null,
  ].filter(Boolean);

  return (
    <li className="flex items-start gap-3 py-3">
      <div className="min-w-0 flex-1">
        <p className={`text-sm font-semibold ${entry.reversed ? "text-ink-muted line-through" : "text-ink-primary"}`}>
          {entryTitle(entry)}
          <span className="ml-1.5 text-xs font-normal text-ink-subtle">#{entry.id}</span>
        </p>
        {note && (
          <p className="truncate text-xs text-ink-muted" title={note}>
            {note}
          </p>
        )}
        <p className="text-xs text-ink-subtle">{meta.join(" · ")}</p>
      </div>
      <SignedAmount amount={entry.amount} sign={entrySign(entry)} struck={entry.reversed} />
      <ReverseEntryButton entry={entry} dialogs={dialogs} />
    </li>
  );
}
