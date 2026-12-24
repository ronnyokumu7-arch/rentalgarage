// src/hooks/dashboard/features/useActivityTab.ts
"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { activityLogsApi } from "@/lib/api/activityLogs";
import { useActivityMapper } from "@/hooks/useActivityMapper";
import type { ActivityData } from "@/components/dashboard/UnifiedActivityCard";
import { useLiveRefresh } from "@/hooks/useLiveRefresh";

type TimeFilter = "today" | "week" | "month";

// ✅ Helper to calculate date ranges for Today / Week / Month
const getDateRange = (filter: TimeFilter): { start_date: string; end_date: string } => {
  const now = new Date();
  const start = new Date(now);
  const end = new Date(now);

  end.setHours(23, 59, 59, 999);

  if (filter === "today") {
    start.setHours(0, 0, 0, 0);
  } else if (filter === "week") {
    const day = start.getDay();
    const diff = start.getDate() - day + (day === 0 ? -6 : 1);
    start.setDate(diff);
    start.setHours(0, 0, 0, 0);
  } else if (filter === "month") {
    start.setDate(1);
    start.setHours(0, 0, 0, 0);
  }

  return {
    start_date: start.toISOString(),
    end_date: end.toISOString(),
  };
};

// One fetch covers all three ranges (from the earlier of the week's and the
// month's start), so switching Today / This week / This month only filters
// what is already here: no request, no spinner, no jump.
const MAX_ITEMS = 100;

export function useActivityTab(initialFilter: TimeFilter = "week", { includeBookings = false } = {}) {
  const [all, setAll] = useState<ActivityData[]>([]);
  const [loading, setLoading] = useState(true);
  const [timeFilter, setTimeFilter] = useState<TimeFilter>(initialFilter);

  // ✅ Use a ref to keep the mapper stable (prevents infinite loop)
  const mapperRef = useRef(useActivityMapper());

  const fetchActivities = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const week = getDateRange("week");
        const month = getDateRange("month");
        const start_date = week.start_date < month.start_date ? week.start_date : month.start_date;

        const response = await activityLogsApi.list({
          start_date,
          end_date: week.end_date,
          recent_activity_only: true,
          include_bookings: includeBookings,
          sort_by_priority: false,
          page: 1,
          page_size: MAX_ITEMS,
        });

        setAll((response.items || []).map((activity) => mapperRef.current.mapActivity(activity)));
      } catch (e) {
        console.error("Failed to fetch activity logs:", e);
        if (!silent) setAll([]);
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [includeBookings]
  );

  useEffect(() => {
    fetchActivities();
  }, [fetchActivities]);

  // The chosen range, newest first (as the server sends them).
  const activities = useMemo(() => {
    const from = new Date(getDateRange(timeFilter).start_date).getTime();
    return all.filter((a) => new Date(a.timestamp).getTime() >= from);
  }, [all, timeFilter]);

  const refetch = useCallback((silent = false) => fetchActivities(silent), [fetchActivities]);

  useLiveRefresh(refetch, true, ["activity"]);

  return {
    activities,
    loading,
    timeFilter,
    setTimeFilter,
    refetch,
  };
}
