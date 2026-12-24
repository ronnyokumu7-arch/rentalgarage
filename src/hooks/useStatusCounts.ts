// src/hooks/useStatusCounts.ts
// Status counts for a list that the server filters by status.
// While a status filter is on, the server only sends that status, so counting the
// current rows would show every other status as 0. This keeps the last full list
// (fetched with no status filter) and counts from it, so the toolbar badges stay
// right while the table is filtered, and lets the table go back to everything at once.
import { useMemo, useRef } from "react";

export function useStatusCounts<T>({
  rows,
  rowsUnfiltered,
  statusFilter,
  statusOf,
  matches,
}: {
  /** The rows the hook holds now. */
  rows: T[];
  /** True when `rows` came from a fetch with no status filter. */
  rowsUnfiltered: boolean;
  /** The status filter in use ("all" when none). */
  statusFilter: string;
  statusOf: (row: T) => string;
  /** The hook's other filters (search, date, method…), without status. */
  matches: (row: T) => boolean;
}): { counts: Record<string, number>; rowsForAll: T[] } {
  const lastFull = useRef<T[]>([]);
  if (rowsUnfiltered) lastFull.current = rows;
  const full = lastFull.current;

  const counts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const row of full) {
      if (!matches(row)) continue;
      const status = statusOf(row);
      counts[status] = (counts[status] ?? 0) + 1;
    }
    // The filtered status is counted from the fresh rows, so it is never stale.
    if (statusFilter !== "all" && !rowsUnfiltered) {
      counts[statusFilter] = rows.filter((row) => matches(row) && statusOf(row) === statusFilter).length;
    }
    return counts;
  }, [full, rows, rowsUnfiltered, statusFilter, statusOf, matches]);

  // Filter just cleared: show the kept full list at once instead of the old filtered
  // rows until the reload lands (the reload then swaps in fresh rows quietly).
  const rowsForAll = statusFilter === "all" && !rowsUnfiltered && full.length > 0 ? full : rows;
  return { counts, rowsForAll };
}
