// src/components/agency-partners/detail/LedgerCard.tsx
// Every earning, deduction and payout, newest first. Corrections are reversals.
"use client";

import { ArrowCounterClockwise, ClockCounterClockwise } from "@phosphor-icons/react";
import EmptyState from "@/components/ui/EmptyState";
import SectionCard from "@/components/ui/SectionCard";
import SkeletonCard from "@/components/ui/SkeletonCard";
import PartnersGate from "@/components/agency-partners/shared/PartnersGate";
import { usePartnerLedger } from "@/hooks/agency-partners/usePartnerLedger";
import type { PartnerDialogs } from "@/hooks/agency-partners/usePartnerDialogs";
import { entrySign, entryTitle, formatDateTime, formatDay, money } from "@/lib/agency-partners/format";
import type { LedgerEntry } from "@/lib/agency-partners/types";

function LedgerRow({ entry, dialogs }: { entry: LedgerEntry; dialogs: PartnerDialogs }) {
  const sign = entrySign(entry);
  const cancelled = entry.reversed;
  const canReverse = !entry.reversed && !entry.reverses_entry_id;
  return (
    <li className="flex items-start gap-3 py-3">
      <div className="min-w-0 flex-1">
        <p className={`text-sm font-semibold ${cancelled ? "text-ink-muted line-through" : "text-ink-primary"}`}>
          {entryTitle(entry)}
          <span className="ml-1.5 text-xs font-normal text-ink-subtle">#{entry.id}</span>
        </p>
        <p className="truncate text-xs text-ink-muted" title={entry.description}>
          {entry.description}
        </p>
        <p className="text-xs text-ink-subtle">
          {formatDateTime(entry.created_at)}
          {entry.period_date && entry.entry_type !== "earning" && ` · cycle from ${formatDay(entry.period_date)}`}
          {cancelled && " · reversed"}
        </p>
      </div>
      <p
        className={`shrink-0 text-sm font-bold tabular-nums ${
          cancelled ? "text-ink-muted line-through" : sign > 0 ? "text-success-text" : "text-ink-primary"
        }`}
      >
        {sign > 0 ? "+" : "−"}
        {money(entry.amount)}
      </p>
      {canReverse ? (
        <button
          type="button"
          onClick={() => dialogs.open({ kind: "reverse", entry })}
          aria-label={`Reverse entry #${entry.id}`}
          title="Reverse"
          className="shrink-0 rounded-lg p-1.5 text-ink-subtle hover:bg-surface-hover hover:text-danger transition-colors"
        >
          <ArrowCounterClockwise size={16} aria-hidden="true" />
        </button>
      ) : (
        <span className="w-7 shrink-0" aria-hidden="true" />
      )}
    </li>
  );
}

export default function LedgerCard({ partnerId, dialogs }: { partnerId: number; dialogs: PartnerDialogs }) {
  const ledger = usePartnerLedger(partnerId);

  return (
    <SectionCard
      title="Money history"
      subtitle="Entries can't be edited or deleted. Reverse a mistake instead."
      icon={ClockCounterClockwise}
    >
      {ledger.loading ? (
        <SkeletonCard variant="list" rows={4} />
      ) : ledger.failed ? (
        <PartnersGate reason="failed" onRetry={() => ledger.retry()} />
      ) : ledger.entries.length === 0 ? (
        <EmptyState
          compact
          icon={ClockCounterClockwise}
          title="Nothing yet"
          description="Earnings appear here as rental days finish. Payouts and deductions you record appear here too."
        />
      ) : (
        <div className="space-y-3">
          <ul className="-my-3 divide-y divide-surface-border">
            {ledger.entries.map((entry) => (
              <LedgerRow key={entry.id} entry={entry} dialogs={dialogs} />
            ))}
          </ul>
          {ledger.hasMore && (
            <button
              type="button"
              onClick={() => ledger.loadMore()}
              disabled={ledger.loadingMore}
              className="btn-ghost w-full rounded-lg py-2 text-xs font-semibold disabled:opacity-50"
            >
              {ledger.loadingMore ? "Loading…" : "Load older entries"}
            </button>
          )}
        </div>
      )}
    </SectionCard>
  );
}
