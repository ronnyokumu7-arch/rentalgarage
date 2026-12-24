// src/components/ui/ListToolbar.tsx
"use client";

import React from "react";
import { MagnifyingGlass as Search, X, Funnel as Filter } from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";
import type { StatusTone } from "@/lib/status";
import FilterDropdown, { FilterOption } from "./FilterDropdown";
import ToolbarBadge from "./ToolbarBadge";

/** A count badge. With `filter` set it filters the table (null = show all). */
export interface ToolbarMetric {
  label: string;
  value: string | number;
  tone?: StatusTone;
  /** The filter value it applies; null shows everything. Leave out for a count only. */
  filter?: string | null;
  icon?: Icon;
}

interface ListToolbarProps {
  metrics?: ToolbarMetric[];
  /** The one thing to act on ("Pending 6"): a badge after the counts, hidden at 0. */
  attention?: ToolbarMetric & { filter: string };
  /** When the badges filter something other than the dropdown (e.g. tasks: dropdown = priority). */
  badgeValue?: string | null;
  onBadgeChange?: (value: string | null) => void;
  leading?: React.ReactNode;
  viewMode?: "active" | "archived";
  onViewModeChange?: (mode: "active" | "archived") => void;
  activeCount?: number;
  archivedCount?: number;

  search: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;

  filterId: string;
  filterLabel: string;
  filterValue: string | null;
  onFilterChange: (value: string | null) => void;
  filterOptions?: FilterOption[];
  filterIcon?: React.ElementType;
  showFilter?: boolean;

  action?: React.ReactNode;
  extraActions?: React.ReactNode;
}

// One row once the toolbar itself (not the screen) is wide enough.
const row = {
  bar: "@5xl:flex-row @5xl:items-center",
  left: "@5xl:flex-shrink-0",
  right: "@5xl:flex-1 @5xl:justify-end",
  search: "@5xl:max-w-xl",
};

export default function ListToolbar({
  metrics = [],
  attention,
  badgeValue,
  onBadgeChange,
  leading,
  viewMode,
  onViewModeChange,
  activeCount,
  archivedCount,
  search,
  onSearchChange,
  searchPlaceholder = "Search...",
  filterId,
  filterLabel,
  filterValue,
  onFilterChange,
  filterOptions = [],
  filterIcon,
  showFilter = true,
  action,
  extraActions,
}: ListToolbarProps) {
  const showToggle = viewMode !== undefined && onViewModeChange !== undefined;
  const hasLeft = showToggle || metrics.length > 0 || !!leading;
  const badgeOn = onBadgeChange ? (badgeValue ?? null) : filterValue;
  const setBadge = onBadgeChange ?? onFilterChange;
  const showAttention = !!attention && (Number(attention.value) > 0 || badgeOn === attention.filter);

  // Click a badge to filter; click the active one again to show everything.
  const badgeClick = (filter: string | null | undefined) =>
    filter === undefined ? undefined : () => setBadge(badgeOn === filter ? null : filter);

  return (
    // Lays out by its own width (not the screen's), since the sidebar takes a share.
    <div className="@container">
      <div className={`flex flex-col gap-3 items-stretch justify-between px-5 pt-4 pb-3 ${row.bar}`}>
        {(hasLeft || showAttention) && (
          <div className={`flex flex-col sm:flex-row sm:items-center gap-3 ${row.left}`}>
            {leading && <div className="flex-shrink-0">{leading}</div>}

            {showToggle && (
              <div className="inline-flex p-1 rounded-ui bg-[var(--color-surface)] border border-[var(--color-surface-border)] flex-shrink-0">
                <button
                  type="button"
                  onClick={() => onViewModeChange!("active")}
                  className={`px-3 h-7 rounded-ui text-xs font-bold transition-all ${
                    viewMode === "active"
                      ? "bg-[var(--color-primary)]/10 text-[var(--color-primary)]"
                      : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
                  }`}
                >
                  Active
                  {activeCount !== undefined && <span className="ml-1 tabular-nums opacity-70">({activeCount})</span>}
                </button>
                <button
                  type="button"
                  onClick={() => onViewModeChange!("archived")}
                  className={`px-3 h-7 rounded-ui text-xs font-bold transition-all ${
                    viewMode === "archived"
                      ? "bg-[var(--color-primary)]/10 text-[var(--color-primary)]"
                      : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
                  }`}
                >
                  Archived
                  {archivedCount !== undefined && (
                    <span className="ml-1 tabular-nums opacity-70">({archivedCount})</span>
                  )}
                </button>
              </div>
            )}

            {(metrics.length > 0 || showAttention) && (
              <div className="hidden sm:flex flex-wrap items-center gap-2" role="group" aria-label="Filter by status">
                {metrics.map((metric) => (
                  <ToolbarBadge
                    key={metric.label}
                    label={metric.label}
                    value={metric.value}
                    tone={metric.tone}
                    icon={metric.icon}
                    active={metric.filter !== undefined && badgeOn === metric.filter}
                    onClick={badgeClick(metric.filter)}
                  />
                ))}
                {/* The one to act on ("Pending 6"): same as the counts, but only there while it has some. */}
                {showAttention && (
                  <ToolbarBadge
                    label={attention.label}
                    value={attention.value}
                    tone={attention.tone ?? "warning"}
                    active={badgeOn === attention.filter}
                    onClick={badgeClick(attention.filter)}
                  />
                )}
              </div>
            )}
          </div>
        )}

        <div className={`flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full ${row.right}`}>
          <div className={`flex items-center gap-2 w-full sm:w-auto sm:flex-1 ${row.search}`}>
            {/* Hover matches the filter button: border warms, icon darkens. */}
            <div className="group relative flex-1 min-w-[200px]">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-ink-subtle)] pointer-events-none transition-colors group-hover:text-[var(--color-ink-muted)] group-focus-within:text-[var(--color-primary)]"
                aria-hidden="true"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full h-10 pl-9 pr-9 rounded-ui border border-[var(--color-surface-border)] bg-[var(--color-surface)] text-[var(--color-ink)] placeholder-[var(--color-ink-subtle)] hover:border-[var(--color-primary)]/40 focus:ring-2 focus:ring-[var(--color-primary)]/20 focus:border-[var(--color-primary)] outline-none transition-[border-color,box-shadow] duration-200 text-sm"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded-ui text-[var(--color-ink-subtle)] hover:text-[var(--color-ink)] transition-all"
                  aria-label="Clear search"
                >
                  <X size={14} aria-hidden="true" />
                </button>
              )}
            </div>

            {showFilter && (
              <FilterDropdown
                filterId={filterId}
                label={filterLabel}
                options={filterOptions}
                value={filterValue}
                onChange={onFilterChange}
                icon={filterIcon || Filter}
              />
            )}
          </div>

          {extraActions && <div className="flex items-center gap-2 flex-shrink-0">{extraActions}</div>}

          {action && <div className="flex-shrink-0">{action}</div>}
        </div>
      </div>
    </div>
  );
}
