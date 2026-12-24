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
import type { Icon } from "@phosphor-icons/react";
import { useEffect, useRef } from "react";
import ActivityFeed from "@/components/dashboard/ActivityFeed";
import { useActivityTab } from "@/hooks/dashboard/features/useActivityTab";

type TimeFilter = "today" | "week" | "month";

const FILTERS: { id: TimeFilter; label: string; icon: Icon }[] = [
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
      {/* Header */}
      <header className="flex items-center gap-3.5 border-b border-surface-border px-5 py-3.5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-ui bg-gradient-brand text-on-brand shadow-sm">
          <Activity size={20} aria-hidden="true" />
        </span>
        <span className="min-w-0">
          <h3 className="flex items-center gap-1.5 text-sm font-bold tracking-tight text-ink-primary">
            Recent Activity
            <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" aria-hidden="true" />
          </h3>
          <span className="block truncate text-xs text-ink-muted">{what}, as they happen</span>
        </span>
      </header>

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
      <div className="border-t border-surface-border bg-surface-sunken/60 p-2">
        <div role="group" aria-label="Time range" className="flex items-center gap-1">
          {FILTERS.map(({ id, label, icon: FilterIcon }) => {
            const active = timeFilter === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTimeFilter(id)}
                aria-pressed={active}
                className={`flex h-8 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-ui px-2 text-xs font-semibold transition-[color,background-color,box-shadow] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 ${
                  active
                    ? "bg-surface text-primary shadow-sm ring-1 ring-surface-border"
                    : "text-ink-muted hover:bg-surface hover:text-ink-primary"
                }`}
              >
                <FilterIcon size={14} weight={active ? "bold" : "regular"} aria-hidden="true" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
