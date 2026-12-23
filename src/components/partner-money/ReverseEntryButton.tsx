// src/components/partner-money/ReverseEntryButton.tsx
// Agency only: reverse one entry. Keeps the column width when an entry can't be reversed.
"use client";

import { ArrowCounterClockwise } from "@phosphor-icons/react";
import type { MoneyEntry } from "@/lib/agency-partners/types";

interface Props {
  entry: MoneyEntry;
  /** Absent in the partner portal: partners can't reverse anything. */
  onReverse?: (entry: MoneyEntry) => void;
}

export default function ReverseEntryButton({ entry, onReverse }: Props) {
  if (!onReverse) return null;
  if (entry.reversed || entry.reverses_entry_id) return <span className="w-7 shrink-0" aria-hidden="true" />;
  return (
    <button
      type="button"
      onClick={() => onReverse(entry)}
      aria-label={`Reverse entry #${entry.id}`}
      title="Reverse"
      className="shrink-0 rounded-ui p-1.5 text-ink-subtle hover:bg-surface-hover hover:text-danger transition-colors"
    >
      <ArrowCounterClockwise size={16} aria-hidden="true" />
    </button>
  );
}
