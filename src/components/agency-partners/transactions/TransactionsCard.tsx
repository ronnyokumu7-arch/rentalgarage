// src/components/agency-partners/transactions/TransactionsCard.tsx
// Every earning, deduction and payout, newest first. Corrections are reversals.
"use client";

import { useMemo } from "react";
import { Receipt } from "@phosphor-icons/react";
import EmptyState from "@/components/ui/EmptyState";
import SectionCard from "@/components/ui/SectionCard";
import SkeletonCard from "@/components/ui/SkeletonCard";
import PartnersGate from "@/components/agency-partners/shared/PartnersGate";
import { usePartnerLedger } from "@/hooks/agency-partners/usePartnerLedger";
import type { PartnerDialogs } from "@/hooks/agency-partners/usePartnerDialogs";
import { useTransactionFilters } from "@/hooks/agency-partners/useTransactionFilters";
import { groupTransactions } from "@/lib/agency-partners/transactions";
import TransactionFiltersBar from "./TransactionFiltersBar";
import TransactionRow from "./TransactionRow";
import TripEarningsRow from "./TripEarningsRow";

export default function TransactionsCard({ partnerId, dialogs }: { partnerId: number; dialogs: PartnerDialogs }) {
  const filters = useTransactionFilters(partnerId);
  const ledger = usePartnerLedger(partnerId, filters.query, filters.ready);
  const items = useMemo(() => groupTransactions(ledger.entries), [ledger.entries]);
  const showCycle = filters.cycle === "all";

  return (
    <SectionCard
      title="Transactions"
      subtitle="Earnings, payouts and deductions. Entries can't be edited; reverse a mistake instead."
      icon={Receipt}
    >
      <div className="space-y-3">
        <TransactionFiltersBar filters={filters} />
        {ledger.loading ? (
          <SkeletonCard variant="list" rows={4} />
        ) : ledger.failed ? (
          <PartnersGate reason="failed" onRetry={() => ledger.retry()} />
        ) : items.length === 0 ? (
          <EmptyState
            compact
            icon={Receipt}
            title={filters.narrowed ? "No transactions here" : "Nothing yet"}
            description={
              filters.narrowed
                ? "Nothing matches these filters. Try another cycle or choose All time."
                : "Earnings appear here as rental days finish. Payouts and deductions you record appear here too."
            }
          />
        ) : (
          <>
            <ul className="divide-y divide-surface-border">
              {items.map((item) =>
                item.kind === "trip" ? (
                  <TripEarningsRow key={item.key} group={item} plate={filters.plateFor(item.vehicleId)} dialogs={dialogs} />
                ) : (
                  <TransactionRow
                    key={item.key}
                    entry={item.entry}
                    plate={filters.plateFor(item.entry.vehicle_id)}
                    showCycle={showCycle}
                    dialogs={dialogs}
                  />
                ),
              )}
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
          </>
        )}
      </div>
    </SectionCard>
  );
}
