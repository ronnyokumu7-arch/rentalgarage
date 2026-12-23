// src/app/dashboard/users/page.tsx
"use client";

import { useSetPageHeader } from "@/context/page-header-context";
import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Users,
  CalendarDots as CalendarClock,
  UserGear as UserCog,
  CalendarDots as CalendarRange,
} from "@phosphor-icons/react/ssr";
import RosterTab from "@/components/users/manage/RosterTab";
import SchedulerTab from "@/components/users/manage/SchedulerTab";
import PremiumTabSwitcher from "@/components/ui/PremiumTabSwitcher";

/* ──────────────────────────────────────────────────────────────────────
   Tabs config
────────────────────────────────────────────────────────────────────── */

export type UserMainTab = "roster" | "scheduler";

interface TabItem {
  id: UserMainTab;
  label: string;
  icon: React.ElementType;
  hiddenOnMobile?: boolean;
}

const TABS: TabItem[] = [
  { id: "roster", label: "Roster", icon: Users },
  { id: "scheduler", label: "Scheduler", icon: CalendarClock, hiddenOnMobile: true },
];

const VALID_TABS = new Set<UserMainTab>(["roster", "scheduler"]);

/* ──────────────────────────────────────────────────────────────────────
   Component
────────────────────────────────────────────────────────────────────── */

export default function UsersPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  /* ✅ URL-driven tab — deep links land on the right tab on any viewport */
  const tabFromUrl = searchParams.get("tab") as UserMainTab | null;
  const initialTab: UserMainTab = tabFromUrl && VALID_TABS.has(tabFromUrl) ? tabFromUrl : "roster";
  const [activeTab, setActiveTab] = useState<UserMainTab>(initialTab);

  // Follow the address bar only when it changes (back/forward, links). Reacting
  // to activeTab too flipped a clicked tab back to the old one for a moment,
  // remounting and reloading both tabs.
  useEffect(() => {
    const t = searchParams.get("tab") as UserMainTab | null;
    if (t && VALID_TABS.has(t)) setActiveTab(t);
  }, [searchParams]);

  const handleTabChange = (tabId: string) => {
    if (!VALID_TABS.has(tabId as UserMainTab)) return;
    const next = tabId as UserMainTab;
    if (next === activeTab) return;
    setActiveTab(next);
    router.push(`/dashboard/users?tab=${next}`, { scroll: false });
  };

  /* Dynamic header info — pre-computed once per tab change */
  const currentTabInfo = {
    roster: {
      title: "Team Roster",
      description: "Manage your team members, assign roles, and control system access.",
      icon: <UserCog size={28} weight="light" className="text-[var(--color-primary)]" aria-hidden="true" />,
    },
    scheduler: {
      title: "Shift Scheduler",
      description: "Plan shifts, manage availability, and track team time allocation.",
      icon: <CalendarRange size={28} weight="light" className="text-[var(--color-primary)]" aria-hidden="true" />,
    },
  }[activeTab];

  // Phones: the top bar carries the title; the big header shows from sm up.
  useSetPageHeader(currentTabInfo.title, currentTabInfo.description);
  return (
    <div className="space-y-6">
      {/* ─── HEADER ──────────────────────────────────────────────── */}
      <div className="hidden sm:flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex">{currentTabInfo.icon}</span>
            <h1 className="text-xl sm:text-2xl font-bold text-[var(--color-ink)] tracking-tight">
              {currentTabInfo.title}
            </h1>
          </div>
          <p className="text-sm sm:text-base leading-relaxed text-[var(--color-ink-muted)] mt-1">
            {currentTabInfo.description}
          </p>
        </div>

        {/* ✅ Desktop switcher — shows the remaining tabs */}
        <div className="hidden md:block">
          <PremiumTabSwitcher tabs={TABS} activeTab={activeTab} onTabChange={handleTabChange} />
        </div>
      </div>

      {/* ─── TAB CONTENT ──────────────────────────────────────────── */}
      <div className="animate-in fade-in duration-200">
        {activeTab === "roster" && <RosterTab />}
        {activeTab === "scheduler" && <SchedulerTab />}
      </div>
    </div>
  );
}
