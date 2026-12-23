// src/app/partner/earnings/page.tsx
// Earnings & payouts: one cycle added up, then every entry behind it.
"use client";

import { Receipt } from "@phosphor-icons/react";
import EmptyState from "@/components/ui/EmptyState";
import SkeletonCard from "@/components/ui/SkeletonCard";
import TransactionFiltersBar from "@/components/partner-money/TransactionFiltersBar";
import TransactionList from "@/components/partner-money/TransactionList";
import AllTimePanel from "@/components/partner/earnings/AllTimePanel";
import StatementPanel from "@/components/partner/earnings/StatementPanel";
import PortalPageHeader from "@/components/partner/shared/PortalPageHeader";
import PortalRetry from "@/components/partner/shared/PortalRetry";
import PortalSection from "@/components/partner/shared/PortalSection";
import { portalKeys, usePortalScope } from "@/hooks/partner/portal/portalKeys";
import { usePortalLedger } from "@/hooks/partner/portal/usePortalLedger";
import { usePortalStatement } from "@/hooks/partner/portal/usePortalStatement";
import { usePortalSummary } from "@/hooks/partner/portal/usePortalSummary";
import { useTransactionFilters } from "@/hooks/partner-money/useTransactionFilters";
import { partnerPortalApi } from "@/lib/api/partnerPortal";
import { payMix } from "@/lib/partner/pay";

export default function PartnerEarningsPage() {
  const { scope, ready } = usePortalScope();
  const filters = useTransactionFilters({
    queryKey: portalKeys.ledgerFilters(scope),
    load: partnerPortalApi.ledgerFilters,
    enabled: ready,
  });
  const allTime = filters.cycle === "all";
  const chosen = filters.cycles.find((c) => c.start === filters.cycle);
  const statement = usePortalStatement(chosen?.start ?? null, filters.ready && !allTime);
  const summary = usePortalSummary();
  const ledger = usePortalLedger(filters.query, filters.ready);

  return (
    <div className="space-y-8 pb-10">
      <PortalPageHeader
        title="Earnings & payouts"
        description="What you've earned, what's been paid, and what's coming."
      >
        <TransactionFiltersBar filters={filters} />
      </PortalPageHeader>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3">
        <div className="min-w-0 xl:sticky xl:top-0">
          <PortalSection
            title={allTime ? "All time" : chosen?.current ? "This cycle" : "Past cycle"}
            description={allTime ? "Everything since you joined." : "How your payout adds up."}
          >
            {!filters.ready || (allTime ? summary.isPending : statement.isPending) ? (
              <SkeletonCard variant="card" rows={4} />
            ) : allTime ? (
              summary.data ? (
                <AllTimePanel summary={summary.data} />
              ) : null
            ) : statement.isError ? (
              <PortalRetry what="this cycle" onRetry={() => void statement.refetch()} />
            ) : statement.data ? (
              <StatementPanel
                statement={statement.data}
                current={chosen?.current ?? false}
                mix={payMix(summary.data)}
              />
            ) : null}
          </PortalSection>
        </div>
        <div className="min-w-0 xl:col-span-2">
          <PortalSection
            title="Transactions"
            description="Every day your cars earned, every payout and any deduction. Tap a trip to see its days."
          >
            {ledger.loading ? (
              <SkeletonCard variant="list" rows={5} />
            ) : ledger.failed ? (
              <PortalRetry what="your transactions" onRetry={() => void ledger.retry()} />
            ) : ledger.entries.length === 0 ? (
              <div className="rounded-ui border border-surface-border bg-surface">
                <EmptyState
                  compact
                  icon={Receipt}
                  title={filters.narrowed ? "Nothing here" : "No transactions yet"}
                  description={
                    filters.narrowed
                      ? "Nothing matches these filters. Try another cycle, or choose All time."
                      : "Each finished day your car spends with a client shows up here."
                  }
                />
              </div>
            ) : (
              <div className="space-y-3">
                <div className="rounded-ui border border-surface-border bg-surface px-5 shadow-card sm:px-6">
                  <TransactionList entries={ledger.entries} plateFor={filters.plateFor} showCycle={allTime} />
                </div>
                {ledger.hasMore && (
                  <button
                    type="button"
                    onClick={() => void ledger.loadMore()}
                    disabled={ledger.loadingMore}
                    className="btn-outline w-full rounded-ui py-3 text-sm font-semibold disabled:opacity-50"
                  >
                    {ledger.loadingMore ? "Loading…" : "Show older transactions"}
                  </button>
                )}
              </div>
            )}
          </PortalSection>
        </div>
      </div>
    </div>
  );
}
