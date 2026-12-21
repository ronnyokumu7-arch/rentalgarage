// src/components/agency-partners/transactions/TransactionsCard.tsx
// Every earning, deduction and payout, newest first. Corrections are reversals.
"use client";

import { Receipt } from "@phosphor-icons/react";
import EmptyState from "@/components/ui/EmptyState";
import SectionCard from "@/components/ui/SectionCard";
import SkeletonCard from "@/components/ui/SkeletonCard";
import PartnersGate from "@/components/agency-partners/shared/PartnersGate";
import { agencyPartnerKeys, useAgencyPartnerScope } from "@/hooks/agency-partners/agencyPartnerKeys";
import { usePartnerLedger } from "@/hooks/agency-partners/usePartnerLedger";
import type { PartnerDialogs } from "@/hooks/agency-partners/usePartnerDialogs";
import { useTransactionFilters } from "@/hooks/partner-money/useTransactionFilters";
import { agencyPartnersApi } from "@/lib/api/agencyPartners";
import TransactionFiltersBar from "@/components/partner-money/TransactionFiltersBar";
import TransactionList from "@/components/partner-money/TransactionList";
import type { MoneyEntry } from "@/lib/agency-partners/types";

export default function TransactionsCard({ partnerId, dialogs }: { partnerId: number; dialogs: PartnerDialogs }) {
  const { scope, isAdmin } = useAgencyPartnerScope();
  const filters = useTransactionFilters({
    queryKey: agencyPartnerKeys.ledgerFilters(scope, partnerId),
    load: () => agencyPartnersApi.ledgerFilters(partnerId),
    enabled: isAdmin && partnerId > 0,
  });
  const onReverse = (entry: MoneyEntry) => dialogs.open({ kind: "reverse", entry });
  const ledger = usePartnerLedger(partnerId, filters.query, filters.ready);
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
        ) : ledger.entries.length === 0 ? (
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
            <TransactionList
              entries={ledger.entries}
              plateFor={filters.plateFor}
              showCycle={showCycle}
              onReverse={onReverse}
            />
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
