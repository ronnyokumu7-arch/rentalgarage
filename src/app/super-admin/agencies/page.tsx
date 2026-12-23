// src/app/super-admin/agencies/page.tsx
"use client";

import { useSetPageHeader } from "@/context/page-header-context";
import { useState } from "react";
import { useTenantsList } from "@/hooks/tenants/useTenantsList";
import { TenantsTable } from "@/components/tenants/TenantsTable";
import TenantSubscriptionVerification from "@/components/admin/TenantSubscriptionVerification";
import CommissionPaymentVerification from "@/components/admin/CommissionPaymentVerification";
import ConfirmDestructiveModal from "@/components/ui/ConfirmDestructiveModal";
import { Buildings as Building2, Wallet, ShieldCheck } from "@phosphor-icons/react/ssr";
import PremiumTabSwitcher from "@/components/ui/PremiumTabSwitcher";

type HubTab = "directory" | "subscriptions" | "commission";

const TABS = [
  { id: "directory", label: "Directory", icon: Building2 },
  { id: "subscriptions", label: "Subscriptions", icon: ShieldCheck },
  { id: "commission", label: "Commission", icon: Wallet },
];

export default function SuperAdminAgenciesPage() {
  const listProps = useTenantsList();
  const [activeTab, setActiveTab] = useState<HubTab>("directory");

  // ✅ Dynamic Header Info (Same pattern as Dashboard)
  const currentTabInfo = {
    directory: {
      title: "Agency Directory",
      description: "Manage tenant directory and oversee registered agencies.",
      icon: <Building2 size={20} aria-hidden="true" />,
    },
    subscriptions: {
      title: "Subscription Approvals",
      description: "Review and verify agency subscription plans and renewals.",
      icon: <ShieldCheck size={20} aria-hidden="true" />,
    },
    commission: {
      title: "Commission Verification",
      description: "Audit and verify commission payments from agency operations.",
      icon: <Wallet size={20} aria-hidden="true" />,
    },
  }[activeTab];

  // Phones: the top bar carries the title; the tabs stay.
  useSetPageHeader(currentTabInfo.title, currentTabInfo.description);
  return (
    <div className="space-y-4 sm:space-y-6 pb-6">
      {/* ✅ HERO HEADER & TAB SWITCHER - Matches Dashboard Design DNA */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="hidden sm:flex items-center gap-3">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-ui bg-[var(--color-primary)]/10 flex items-center justify-center text-[var(--color-primary)] flex-shrink-0">
            {currentTabInfo.icon}
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-[var(--color-ink)] font-display tracking-tight">
              {currentTabInfo.title}
            </h1>
            <p className="ml-10 text-sm sm:text-base leading-relaxed text-[var(--color-ink-muted)] hidden sm:block">
              {currentTabInfo.description}
            </p>
          </div>
        </div>

        {/* ✅ Imported Reusable Premium Tab Switcher - Optimized for Mobile & Desktop */}
        <PremiumTabSwitcher tabs={TABS} activeTab={activeTab} onTabChange={(tabId) => setActiveTab(tabId as HubTab)} />
      </div>

      {/* ✅ MAIN CONTENT - Fills remaining space without heavy borders */}
      <main className="space-y-6">
        {activeTab === "directory" && <TenantsTable {...listProps} />}
        {activeTab === "subscriptions" && <TenantSubscriptionVerification />}
        {activeTab === "commission" && <CommissionPaymentVerification />}
      </main>

      {/* ✅ DESTRUCTIVE ACTION CONFIRMATION MODAL */}
      <ConfirmDestructiveModal
        open={!!listProps.pending}
        title={listProps.pending?.type === "suspend" ? "Suspend Agency" : "Move Agency to Vault"}
        message={
          listProps.pending?.type === "suspend"
            ? `This will immediately lock every user under ${listProps.pending?.tenant.name}. They will be unable to sign in, book trips, or generate contracts until unsuspended.`
            : `This permanently removes ${listProps.pending?.tenant.name} from active operations. All their data is preserved and can be restored later.`
        }
        confirmWord={listProps.pending?.tenant.name || ""}
        confirmLabel={listProps.pending?.type === "suspend" ? "Suspend Agency" : "Vault Agency"}
        dangerVariant="danger"
        loading={listProps.actionLoadingId === listProps.pending?.tenant.id}
        onConfirm={listProps.executePending}
        onCancel={() => listProps.setPending(null)}
      />
    </div>
  );
}
