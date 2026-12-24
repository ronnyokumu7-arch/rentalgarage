// src/components/dashboard/RecentActivityWidget.tsx
// "Recent Activity": payments received and contracts sent or signed, plus
// booking events on the Dashboard. The same widget on the Dashboard and the
// Financials overview. Opens on This week.
"use client";

import {
  Pulse as Activity,
  Clock,
  CalendarBlank,
  CalendarDots,
  CircleNotch as Loader2,
} from "@phosphor-icons/react/ssr";
import { useEffect, useRef } from "react";
import ActivityFeed from "@/components/dashboard/ActivityFeed";
import { WidgetHeader, WidgetTabs, type WidgetTab } from "@/components/dashboard/WidgetParts";
import { useActivityTab } from "@/hooks/dashboard/features/useActivityTab";

type TimeFilter = "today" | "week" | "month";

const FILTERS: WidgetTab<TimeFilter>[] = [
  { id: "today", label: "Today", icon: Clock },
  { id: "week", label: "This week", icon: CalendarBlank },
  { id: "month", label: "This month", icon: CalendarDots },
];

const EMPTY_TEXT: Record<TimeFilter, string> = {
  today: "Nothing yet today.",
  week: "Nothing yet this week.",
  month: "Nothing yet this month.",
};

export default function RecentActivityWidget({
  refreshKey,
  includeBookings = false,
}: {
  /** Change it to reload, e.g. after recording a payment on the same page. */
  refreshKey?: number;
  /** The Dashboard also shows bookings created, status and date changes. */
  includeBookings?: boolean;
} = {}) {
  const { activities, loading, timeFilter, setTimeFilter, refetch } = useActivityTab("week", { includeBookings });
  const what = includeBookings ? "Bookings, payments and contracts" : "Payments and contracts";

  const firstKey = useRef(refreshKey);
  useEffect(() => {
    if (refreshKey !== firstKey.current) refetch(true);
  }, [refreshKey, refetch]);

  return (
    <section
      aria-label="Recent activity"
      className="flex flex-col overflow-hidden rounded-ui border border-surface-border bg-surface shadow-card"
    >
      <WidgetHeader icon={Activity} title="Recent Activity" subtitle={`${what}, as they happen`} live />

      {/* List */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-12 text-ink-muted">
          <Loader2 size={24} className="mb-3 animate-spin text-primary" aria-hidden="true" />
          <p className="text-sm font-medium">Loading activity...</p>
        </div>
      ) : activities.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
          <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-ui border border-surface-border bg-surface-sunken">
            <Activity size={22} className="text-ink-subtle" aria-hidden="true" />
          </span>
          <p className="text-sm font-bold text-ink-primary">{EMPTY_TEXT[timeFilter]}</p>
          <p className="mt-1 text-xs text-ink-muted">
            {includeBookings ? "Bookings, payments and contracts" : "Payments and contract updates"} will appear here.
          </p>
        </div>
      ) : (
        <ActivityFeed activities={activities.slice(0, 20)} />
      )}

      {/* Time range */}
      <WidgetTabs tabs={FILTERS} active={timeFilter} onChange={setTimeFilter} label="Time range" />
    </section>
  );
}
