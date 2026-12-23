// src/components/users/manage/UsersHeader.tsx
"use client";

import React from "react";
import { Users, CalendarDots as CalendarDays } from "@phosphor-icons/react/ssr";
import PageHeader from "@/components/ui/PageHeader";
import PremiumTabSwitcher from "@/components/ui/PremiumTabSwitcher";

export type UserMainTab = "roster" | "scheduler";

interface UsersHeaderProps {
  activeTab: UserMainTab;
  onTabChange: (tab: UserMainTab) => void;
}

const TABS = [
  { id: "roster", label: "Team Roster", icon: Users },
  { id: "scheduler", label: "Duty Scheduler", icon: CalendarDays },
];

const TAB_INFO = {
  roster: {
    title: "Team Management",
    description: "Manage executive leadership, staff accounts, verification steps, and system access.",
    icon: Users,
  },
  scheduler: {
    title: "Duty & Shift Scheduler",
    description: "Plan shift timelines, monitor workload distribution, and assign operational tasks.",
    icon: CalendarDays,
  },
};

export default function UsersHeader({ activeTab, onTabChange }: UsersHeaderProps) {
  const info = TAB_INFO[activeTab];

  return (
    <PageHeader title={info.title} subtitle={info.description} icon={info.icon}>
      <PremiumTabSwitcher tabs={TABS} activeTab={activeTab} onTabChange={(id) => onTabChange(id as UserMainTab)} />
    </PageHeader>
  );
}
