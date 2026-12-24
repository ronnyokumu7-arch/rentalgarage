// src/components/financials/OverviewTab.tsx
"use client";

import { useState } from "react";
import { CircleNotch as Loader2, WarningCircle as AlertCircle, Lightning as Zap } from "@phosphor-icons/react/ssr";
import { useFinancialOverview } from "@/hooks/financials/useFinancialOverview";

import RevenueOverviewWidget from "./overview/RevenueOverviewWidget";
import InvoiceStatusWidget from "./overview/InvoiceStatusWidget";
import ContractHealthWidget from "./overview/ContractHealthWidget";
import QuickActions from "./overview/QuickActions";
import SectionCard from "@/components/ui/SectionCard";
import RecentActivityWidget from "@/components/dashboard/RecentActivityWidget";

// ✅ NEW: Import the modals
import CreateQuotationModal from "./invoices/CreateQuotationModal";
import RecordPaymentModal from "./invoices/RecordPaymentModal";
import GenerateContractModal from "./contracts/GenerateContractModal";

export default function OverviewTab() {
  // ✅ REMOVED: useRouter (no longer needed for quick actions)
  // Bumped after an action here, so Recent Activity reloads at once.
  const [activityKey, setActivityKey] = useState(0);
  const { data, loading, error, refetch, retry } = useFinancialOverview();

  // ✅ NEW: Modal State
  const [isQuotationModalOpen, setIsQuotationModalOpen] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [isContractModalOpen, setIsContractModalOpen] = useState(false);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-96 text-[var(--color-ink-muted)]">
        <Loader2 className="w-8 h-8 animate-spin mb-4 text-[var(--color-primary)]" aria-hidden="true" />
        <p className="text-sm font-medium">Loading financial cockpit...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex flex-col items-center justify-center h-96 text-[var(--color-danger-text)]">
        <AlertCircle className="w-8 h-8 mb-4" aria-hidden="true" />
        <p className="text-sm font-medium mb-2">Failed to load dashboard data</p>
        <button
          onClick={() => void retry()}
          className="text-xs px-4 py-2 rounded-ui bg-[var(--color-surface-hover)] hover:bg-[var(--color-surface-border)] transition-colors"
        >
          Try Again
        </button>
      </div>
    );
  }

  // ✅ Modal callbacks - These refetch the data after an action is completed
  const handleQuotationCreated = () => {
    setIsQuotationModalOpen(false);
    refetch();
    setActivityKey((k) => k + 1);
  };

  const handlePaymentRecorded = () => {
    setIsPaymentModalOpen(false);
    refetch();
    setActivityKey((k) => k + 1);
  };

  const handleContractGenerated = () => {
    setIsContractModalOpen(false);
    refetch();
    setActivityKey((k) => k + 1);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in animate-duration-500">
      <div className="lg:col-span-2 space-y-6">
        <RevenueOverviewWidget data={data.revenue_overview} />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <InvoiceStatusWidget data={data.invoice_status} />
          <ContractHealthWidget data={data.contract_health} />
        </div>
      </div>

      <div className="space-y-6">
        {/* The same widget as on the Dashboard; opens on This week */}
        <RecentActivityWidget refreshKey={activityKey} />

        <SectionCard title="Quick Actions" subtitle="Common tasks at your fingertips" icon={Zap}>
          <QuickActions
            onOpenCreateQuotation={() => setIsQuotationModalOpen(true)}
            onOpenRecordPayment={() => setIsPaymentModalOpen(true)}
            onOpenGenerateContract={() => setIsContractModalOpen(true)}
          />
        </SectionCard>
      </div>

      {/* ✅ NEW: Render Modals at the bottom */}
      <CreateQuotationModal
        open={isQuotationModalOpen}
        onClose={() => setIsQuotationModalOpen(false)}
        onCreated={handleQuotationCreated}
      />

      <RecordPaymentModal
        open={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        onPaymentRecorded={handlePaymentRecorded}
        invoice={null} // ✅ Default to no invoice; user selects one inside the modal
      />

      <GenerateContractModal
        open={isContractModalOpen}
        onClose={() => setIsContractModalOpen(false)}
        onGenerated={handleContractGenerated}
      />
    </div>
  );
}
