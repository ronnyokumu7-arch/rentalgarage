// src/app/dashboard/website/page.tsx
// Website: the agency's own public website (e.g. royride.com).
//   Requests — what customers asked for on the website (never holds a car)
//   Cars     — which cars customers can see, and what to fix for the rest
//   Connect  — the secret key the website uses (admins)
"use client";

import { useState } from "react";
import { CarProfile, Globe, Plugs, Tray } from "@phosphor-icons/react/ssr";
import PageHeader from "@/components/ui/PageHeader";
import PremiumTabSwitcher from "@/components/ui/PremiumTabSwitcher";
import MobileFloatingSegment from "@/components/ui/MobileFloatingSegment";
import WebsiteRequestsPanel from "@/components/website/WebsiteRequestsPanel";
import WebsiteListingPanel from "@/components/website/WebsiteListingPanel";
import WebsiteKeyPanel from "@/components/website/WebsiteKeyPanel";
import { useAuth } from "@/context/auth-context";
import { useSetPageHeader } from "@/context/page-header-context";

const TABS = [
  { id: "requests", label: "Requests", icon: Tray },
  { id: "cars", label: "Cars", icon: CarProfile },
  { id: "connect", label: "Connect", icon: Plugs },
] as const;
type TabId = (typeof TABS)[number]["id"];

const INFO: Record<TabId, { title: string; description: string }> = {
  requests: {
    title: "Website Requests",
    description: "Customers who asked for a car on your website. Call them back, then book as usual.",
  },
  cars: {
    title: "Cars on Your Website",
    description: "What customers can see, and what to fix for the cars that are hidden.",
  },
  connect: {
    title: "Connect Your Website",
    description: "The secret key your website uses to show your cars and send requests.",
  },
};

export default function WebsitePage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "tenant_admin" && Boolean(user?.tenant_id);
  const [tab, setTab] = useState<TabId>("requests");
  const info = INFO[tab];

  // Phones: the top bar carries the title, a floating switch the tab.
  useSetPageHeader(info.title, info.description);

  return (
    <div className="space-y-6">
      <PageHeader
        className="hidden sm:block"
        title={info.title}
        subtitle={info.description}
        icon={<Globe size={28} weight="light" className="text-[var(--color-primary)]" aria-hidden="true" />}
        stackBelow="lg"
      >
        <PremiumTabSwitcher tabs={[...TABS]} activeTab={tab} onTabChange={(id) => setTab(id as TabId)} />
      </PageHeader>

      <div className="animate-in fade-in animate-duration-300">
        {tab === "requests" && <WebsiteRequestsPanel />}
        {tab === "cars" && <WebsiteListingPanel />}
        {tab === "connect" && <WebsiteKeyPanel isAdmin={isAdmin} />}
      </div>

      <MobileFloatingSegment
        segments={[...TABS]}
        active={tab}
        onChange={(id) => setTab(id as TabId)}
        triggerIcon={Globe}
        triggerAriaLabel="Switch website view"
      />
    </div>
  );
}
