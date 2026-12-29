// src/components/dashboard/ActionCenterWidget.tsx
"use client";

import { useState, useEffect, useRef } from "react";
import { CalendarCheck, ArrowUUpLeft as Undo2 } from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";

import UpcomingRentalsTabContent from "@/components/dashboard/features/UpcomingRentalsTabContent";
import ReturningTodayTabContent from "@/components/dashboard/features/ReturningTodayTabContent";
import { useUpcomingRentalsTab } from "@/hooks/dashboard/features/useUpcomingRentalsTab";
import { useReturningTodayTab } from "@/hooks/dashboard/features/useReturningTodayTab";
import { WidgetHeader, WidgetTabs, type WidgetTab } from "@/components/dashboard/WidgetParts";

type SubTab = "upcoming" | "returning";

const HEADER_COPY: Record<SubTab, { title: string; description: string; icon: Icon }> = {
  upcoming: {
    title: "Upcoming",
    description: "Bookings waiting to start",
    icon: CalendarCheck,
  },
  returning: {
    title: "Returning",
    description: "Cars coming back in the next 24 hours",
    icon: Undo2,
  },
};

export default function ActionCenterWidget() {
  const [activeSubTab, setActiveSubTab] = useState<SubTab>("upcoming");

  // ✅ Both hooks mount together — counts drive the toggle badge + smart default
  const { rentals, loading: upcomingLoading, refetch: refetchUpcoming } = useUpcomingRentalsTab();
  const { returns, loading: returningLoading, isOverdue, refetch: refetchReturning } = useReturningTodayTab();

  // ✅ SMART DEFAULT — one-shot. Runs after both hooks resolve their first load.
  const hasInitializedDefault = useRef(false);
  useEffect(() => {
    if (hasInitializedDefault.current) return;
    if (upcomingLoading || returningLoading) return;
    hasInitializedDefault.current = true;
    if (returns.length > 0) {
      setActiveSubTab("returning");
    }
  }, [upcomingLoading, returningLoading, returns.length]);

  const headerCopy = HEADER_COPY[activeSubTab];

  const tabs: WidgetTab<SubTab>[] = [
    {
      id: "upcoming",
      label: "Upcoming",
      icon: CalendarCheck,
      count: upcomingLoading ? undefined : rentals.length,
    },
    {
      id: "returning",
      label: "Returning",
      icon: Undo2,
      count: returningLoading ? undefined : returns.length,
    },
  ];

  return (
    <section
      aria-label="Upcoming and returning"
      className="flex flex-col overflow-hidden rounded-ui border border-surface-border bg-surface shadow-card"
    >
      <WidgetHeader icon={headerCopy.icon} title={headerCopy.title} subtitle={headerCopy.description} />

      <div className="flex-1 overflow-y-auto custom-scrollbar px-4 py-4 sm:p-5 max-h-[560px]">
        {activeSubTab === "upcoming" && (
          <UpcomingRentalsTabContent rentals={rentals} loading={upcomingLoading} refetch={refetchUpcoming} />
        )}
        {activeSubTab === "returning" && (
          <ReturningTodayTabContent
            returns={returns}
            loading={returningLoading}
            isOverdue={isOverdue}
            refetch={refetchReturning}
          />
        )}
      </div>

      <WidgetTabs
        tabs={tabs}
        active={activeSubTab}
        onChange={setActiveSubTab}
        label="Bookings to show"
        alwaysShowLabels
      />
    </section>
  );
}
