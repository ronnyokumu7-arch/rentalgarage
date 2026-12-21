// src/components/agency-partners/transactions/ReverseEntryButton.tsx
// Opens the reverse dialog for one entry, or keeps the column width when it can't be reversed.
"use client";

import { ArrowCounterClockwise } from "@phosphor-icons/react";
import type { PartnerDialogs } from "@/hooks/agency-partners/usePartnerDialogs";
import type { LedgerEntry } from "@/lib/agency-partners/types";

export default function ReverseEntryButton({ entry, dialogs }: { entry: LedgerEntry; dialogs: PartnerDialogs }) {
  if (entry.reversed || entry.reverses_entry_id) return <span className="w-7 shrink-0" aria-hidden="true" />;
  return (
    <button
      type="button"
      onClick={() => dialogs.open({ kind: "reverse", entry })}
      aria-label={`Reverse entry #${entry.id}`}
      title="Reverse"
      className="shrink-0 rounded-lg p-1.5 text-ink-subtle hover:bg-surface-hover hover:text-danger transition-colors"
    >
      <ArrowCounterClockwise size={16} aria-hidden="true" />
    </button>
  );
}
