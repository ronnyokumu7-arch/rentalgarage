// src/components/partner/overview/RecentActivity.tsx
// The latest money movements: earnings by trip, payouts and deductions.
"use client";

import { Receipt } from "@phosphor-icons/react";
import EmptyState from "@/components/ui/EmptyState";
import SkeletonCard from "@/components/ui/SkeletonCard";
import TransactionList from "@/components/partner-money/TransactionList";
import PortalRetry from "@/components/partner/shared/PortalRetry";
import { usePortalLedger } from "@/hooks/partner/portal/usePortalLedger";

const NO_FILTERS = {};

export default function RecentActivity({ plateFor }: { plateFor: (id: number | null) => string | null }) {
  const ledger = usePortalLedger(NO_FILTERS);

  if (ledger.loading) return <SkeletonCard variant="list" rows={4} />;
  if (ledger.failed) return <PortalRetry what="your recent activity" onRetry={() => ledger.retry()} />;
  if (ledger.entries.length === 0) {
    return (
      <div className="rounded-2xl border border-surface-border bg-surface">
        <EmptyState
          compact
          icon={Receipt}
          title="No activity yet"
          description="Each finished day your car spends with a client shows up here, along with every payout."
        />
      </div>
    );
  }
  return (
    <div className="rounded-2xl border border-surface-border bg-surface px-5 shadow-card sm:px-6">
      <TransactionList entries={ledger.entries} plateFor={plateFor} showCycle limit={5} />
    </div>
  );
}
