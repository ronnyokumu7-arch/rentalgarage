// src/app/super-admin/agencies/page.tsx
"use client";

import { useSetPageHeader } from "@/context/page-header-context";
import { useEffect, useState } from "react";
import { useTenantsList } from "@/hooks/tenants/useTenantsList";
import { TenantsTable } from "@/components/tenants/TenantsTable";
import TenantSubscriptionVerification from "@/components/admin/TenantSubscriptionVerification";
import CommissionPaymentVerification from "@/components/admin/CommissionPaymentVerification";
import ConfirmDestructiveModal from "@/components/ui/ConfirmDestructiveModal";
import { Buildings as Building2, Wallet, ShieldCheck, Tray } from "@phosphor-icons/react/ssr";
import PremiumTabSwitcher from "@/components/ui/PremiumTabSwitcher";
import PageHeader from "@/components/ui/PageHeader";
import AgencyRequestsPanel from "@/components/admin/agency-requests/AgencyRequestsPanel";

type HubTab = "directory" | "requests" | "subscriptions" | "commission";
const HUB_TABS: HubTab[] = ["directory", "requests", "subscriptions", "commission"];

const TABS = [
  { id: "directory", label: "Directory", icon: Building2 },
  { id: "requests", label: "Requests", icon: Tray },
  { id: "subscriptions", label: "Subscriptions", icon: ShieldCheck },
  { id: "commission", label: "Commission", icon: Wallet },
];

export default function SuperAdminAgenciesPage() {
  const listProps = useTenantsList();
  const [activeTab, setActiveTab] = useState<HubTab>("directory");

  // ?tab=requests (the "new demo request" email links here) opens that tab.
  useEffect(() => {
    const tab = new URLSearchParams(window.location.search).get("tab") as HubTab | null;
    if (tab && HUB_TABS.includes(tab)) setActiveTab(tab);
  }, []);

  // ✅ Dynamic Header Info (Same pattern as Dashboard)
  const currentTabInfo = {
    directory: {
      title: "Agency Directory",
      description: "Manage tenant directory and oversee registered agencies.",
      icon: <Building2 size={20} aria-hidden="true" />,
    },
    requests: {
      title: "Agency Requests",
      description: "Demo requests from the website. Create an agency or turn them down.",
      icon: <Tray size={20} aria-hidden="true" />,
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
      <PageHeader
        title={currentTabInfo.title}
        subtitle={currentTabInfo.description}
        icon={currentTabInfo.icon}
        hideTitleOnPhone
        stackBelow="lg"
      >
        <PremiumTabSwitcher tabs={TABS} activeTab={activeTab} onTabChange={(tabId) => setActiveTab(tabId as HubTab)} />
      </PageHeader>

      {/* ✅ MAIN CONTENT - Fills remaining space without heavy borders */}
      <main className="space-y-6">
        {activeTab === "directory" && <TenantsTable {...listProps} />}
        {activeTab === "requests" && <AgencyRequestsPanel />}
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
