// src/components/ui/ListToolbar.tsx
"use client";

import React from "react";
import { MagnifyingGlass as Search, X, Funnel as Filter } from "@phosphor-icons/react/ssr";
import FilterDropdown, { FilterOption } from "./FilterDropdown";

export interface ToolbarMetric {
  label: string;
  value: string | number;
  className?: string;
}

interface ListToolbarProps {
  metrics?: ToolbarMetric[];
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

export default function ListToolbar({
  metrics = [],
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

  return (
    <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between px-5 pt-4 pb-3">
      {hasLeft && (
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 lg:flex-shrink-0">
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
                {archivedCount !== undefined && <span className="ml-1 tabular-nums opacity-70">({archivedCount})</span>}
              </button>
            </div>
          )}

          {metrics.length > 0 && (
            <div className="hidden sm:flex items-center gap-3 sm:gap-4 py-1">
              {metrics.map((metric, index) => (
                <React.Fragment key={`${metric.label}-${index}`}>
                  {index > 0 && <div className="w-px h-3 bg-[var(--color-surface-border)] flex-shrink-0" />}
                  <div className="flex items-center gap-2 whitespace-nowrap">
                    <span className="text-xs font-medium text-[var(--color-ink-muted)]">{metric.label}</span>
                    <span className={`text-xs font-bold tabular-nums ${metric.className || "text-[var(--color-ink)]"}`}>
                      {metric.value}
                    </span>
                  </div>
                </React.Fragment>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full lg:flex-1 lg:justify-end">
        <div className="flex items-center gap-2 w-full sm:w-auto sm:flex-1 lg:max-w-xl">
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
  );
}
