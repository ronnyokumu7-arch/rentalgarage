// src/components/financials/OverviewTab.tsx
"use client";

import { useState } from "react";
import {
  CircleNotch as Loader2,
  WarningCircle as AlertCircle,
  Clock,
  Calendar,
  CalendarDots as CalendarDays,
  ClockCounterClockwise,
  Lightning as Zap,
} from "@phosphor-icons/react/ssr";
import { useFinancialOverview } from "@/hooks/financials/useFinancialOverview";

import RevenueOverviewWidget from "./overview/RevenueOverviewWidget";
import InvoiceStatusWidget from "./overview/InvoiceStatusWidget";
import ContractHealthWidget from "./overview/ContractHealthWidget";
import ActivityFeed from "./overview/ActivityFeed";
import QuickActions from "./overview/QuickActions";
import SectionCard from "@/components/ui/SectionCard";

// ✅ NEW: Import the modals
import CreateQuotationModal from "./invoices/CreateQuotationModal";
import RecordPaymentModal from "./invoices/RecordPaymentModal";
import GenerateContractModal from "./contracts/GenerateContractModal";

type TimeFilter = "today" | "week" | "month";

const TIME_FILTERS: { id: TimeFilter; label: string; icon: React.ElementType }[] = [
  { id: "today", label: "Today", icon: Clock },
  { id: "week", label: "This week", icon: Calendar },
  { id: "month", label: "This month", icon: CalendarDays },
];

export default function OverviewTab() {
  // ✅ REMOVED: useRouter (no longer needed for quick actions)
  const [timeFilter, setTimeFilter] = useState<TimeFilter>("today");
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

  // Filter activities based on time selection (client-side filtering)
  const filterActivitiesByTime = (activities: typeof data.recent_activity) => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);

    return activities
      .filter((activity) => {
        // ✅ FIXED: Use activity.created_at (raw ActivityLog field)
        const activityDate = new Date(activity.created_at);
        if (timeFilter === "today") return activityDate >= today;
        if (timeFilter === "week") return activityDate >= weekAgo;
        if (timeFilter === "month") return activityDate >= monthAgo;
        return true;
      })
      .slice(0, 10); // ✅ Feed window shows ~3 cards; the rest scrolls
  };

  const filteredActivities = filterActivitiesByTime(data.recent_activity);

  // ✅ Modal callbacks - These refetch the data after an action is completed
  const handleQuotationCreated = () => {
    setIsQuotationModalOpen(false);
    refetch();
  };

  const handlePaymentRecorded = () => {
    setIsPaymentModalOpen(false);
    refetch();
  };

  const handleContractGenerated = () => {
    setIsContractModalOpen(false);
    refetch();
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
        <SectionCard
          title="Recent Activity"
          subtitle="Live feed of your business"
          icon={ClockCounterClockwise}
          padding={false}
          actions={
            <div
              className="flex items-center gap-0.5 p-0.5 rounded-ui border border-surface-border bg-surface"
              role="group"
              aria-label="Time range"
            >
              {TIME_FILTERS.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTimeFilter(id)}
                  aria-pressed={timeFilter === id}
                  title={label}
                  className={`w-7 h-7 flex items-center justify-center rounded-ui cursor-pointer transition-[color,background-color] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 ${
                    timeFilter === id
                      ? "bg-primary text-white"
                      : "text-ink-muted hover:bg-surface-hover hover:text-ink-primary"
                  }`}
                >
                  <Icon size={15} aria-hidden="true" />
                </button>
              ))}
            </div>
          }
        >
          {/* ActivityFeed scrolls on its own: about three cards, then the rest */}
          <ActivityFeed activities={filteredActivities} />
        </SectionCard>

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
