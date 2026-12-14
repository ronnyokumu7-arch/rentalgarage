// src/components/ui/ListToolbar.tsx
"use client";

import { MagnifyingGlass as Search, X } from "@phosphor-icons/react/ssr";
import FilterDropdown, { FilterOption } from "./FilterDropdown";

export interface ToolbarMetric {
  label: string;
  value: string | number;
  className?: string; // e.g., "text-[var(--color-success-text)]"
}

interface ListToolbarProps {
  metrics?: ToolbarMetric[];
  search: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  filterId: string;
  filterLabel: string;
  filterValue: string | null;
  onFilterChange: (value: string | null) => void;
  filterOptions: FilterOption[];
  filterIcon?: React.ElementType;
  action: React.ReactNode; // The primary CTA button
  extraActions?: React.ReactNode; // Optional secondary actions (e.g., checkboxes, export)
}

export default function ListToolbar({
  metrics = [],
  search,
  onSearchChange,
  searchPlaceholder = "Search...",
  filterId,
  filterLabel,
  filterValue,
  onFilterChange,
  filterOptions,
  filterIcon,
  action,
  extraActions,
}: ListToolbarProps) {
  return (
    <div className="p-4 border-b border-[var(--color-surface-border)] bg-[var(--color-surface-hover)]/50 flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between">
      {/* Left: Metrics */}
      {metrics.length > 0 && (
        <div className="hidden sm:flex lg:flex-shrink-0 items-center gap-3 sm:gap-4 py-1">
          {metrics.map((metric, index) => (
            <div key={index} className="flex items-center gap-2 whitespace-nowrap">
              <span className="text-xs font-medium text-[var(--color-ink-muted)]">{metric.label}</span>
              <span className={`text-xs font-bold tabular-nums ${metric.className || "text-[var(--color-ink)]"}`}>
                {metric.value}
              </span>
              {index < metrics.length - 1 && (
                <div className="w-px h-3 bg-[var(--color-surface-border)] flex-shrink-0 ml-3 sm:ml-4" />
              )}
            </div>
          ))}
        </div>
      )}

      {/* Right: Search + Filter + Actions */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full lg:flex-1 lg:justify-end">
        
        {/* Search + Filter Group: Stretches to fill available space, capped for ultrawide */}
        <div className="flex items-center gap-2 w-full sm:w-auto sm:flex-1 lg:max-w-xl">
          
          {/* Search Input: min-w prevents collapsing, h-9 locks the height */}
          <div className="relative flex-1 min-w-[200px]">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-ink-subtle)] pointer-events-none" aria-hidden="true" />
            <input
              type="text"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full h-9 pl-9 pr-9 rounded-xl border border-[var(--color-surface-border)] bg-[var(--color-surface)] text-[var(--color-ink)] placeholder-[var(--color-ink-subtle)] focus:ring-2 focus:ring-[var(--color-primary)]/20 focus:border-[var(--color-primary)] outline-none transition-all text-sm"
            />
            {search && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded-md text-[var(--color-ink-subtle)] hover:text-[var(--color-ink)] transition-all"
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Filter Dropdown: Internally locked to h-9 */}
          <FilterDropdown
            filterId={filterId}
            label={filterLabel}
            options={filterOptions}
            value={filterValue}
            onChange={onFilterChange}
            icon={filterIcon}
          />
        </div>

        {/* Extra Actions (e.g., Export, Show Archived) */}
        {extraActions && (
          <div className="flex items-center gap-2">
            {extraActions}
          </div>
        )}

        {/* Primary Action (CTA Button) */}
        {action}
      </div>
    </div>
  );
}
