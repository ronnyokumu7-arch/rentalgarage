// src/components/ui/MobilePageToolbar.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { MagnifyingGlass as Search, X } from "@phosphor-icons/react/ssr";
import FilterDropdown, { FilterOption, FilterFooterAction } from "@/components/ui/FilterDropdown";

/* ──────────────────────────────────────────────────────────────────────
   Types
────────────────────────────────────────────────────────────────────── */

export interface ToolbarSegment {
  id: string;
  label: string;
  icon?: React.ElementType;
}

export interface ToolbarFilter {
  id: string;
  label: string;
  options: FilterOption[];
  value: string | null;
  onChange: (value: string | null) => void;
  icon?: React.ElementType;
  allowClear?: boolean;
  /** Optional command under the options, e.g. "New collection". */
  footerAction?: FilterFooterAction;
}

export interface ToolbarBulkAction {
  label: string;
  icon: React.ElementType;
  onClick: () => void;
  /** Highlight the main bulk action. */
  primary?: boolean;
}

/** Select mode: when count > 0 the search row is replaced by "N selected" and the bulk actions. */
export interface ToolbarSelection {
  count: number;
  onClear: () => void;
  actions: ToolbarBulkAction[];
}

interface MobilePageToolbarProps {
  // Row 1 — search
  search: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  /** Lets the page hide banners or floating buttons while the person types. */
  onSearchFocus?: () => void;
  onSearchBlur?: () => void;

  // Row 1 — segment control (optional — omit to render search + filters only)
  segment?: string;
  onSegmentChange?: (value: string) => void;
  segments?: ToolbarSegment[];
  /**
   * How the segment control behaves.
   * - "select" (default): shows active segment's icon, lists ALL segments with active marked.
   * - "navigate": fixed trigger icon, lists OTHER segments as destinations.
   * - "toggle": fixed trigger icon, no popover — tapping immediately switches to the
   *             other segment. Use only when exactly two segments exist.
   */
  segmentMenuMode?: "select" | "navigate" | "toggle";
  /** Required for "navigate" and "toggle" modes. Fixed trigger icon. */
  segmentTriggerIcon?: React.ElementType;
  /** Optional title for the trigger button. */
  segmentTriggerLabel?: string;

  // Row 1 — filters
  filters?: ToolbarFilter[];

  // Row 2 — primary action (omit when the page uses floating buttons)
  primaryAction?: React.ReactNode;

  /** Select mode with bulk actions. */
  selection?: ToolbarSelection;
  /** Stay pinned under the top bar while the list scrolls (default: on). */
  sticky?: boolean;
  /**
   * The bar is the first thing on the page (default). It then starts flush
   * under the top bar and is pinned from the first pixel. Set false when
   * something (a banner) sits above it; that scrolls away, then the bar pins.
   */
  flush?: boolean;
  /**
   * Hide from md up, for pages that show the desktop ListToolbar there.
   * Use this rather than a hidden wrapper: a wrapper ends the pinning.
   */
  mobileOnly?: boolean;
}

/* ──────────────────────────────────────────────────────────────────────
   Component
────────────────────────────────────────────────────────────────────── */

export default function MobilePageToolbar({
  search,
  onSearchChange,
  searchPlaceholder = "Search...",
  onSearchFocus,
  onSearchBlur,
  segment,
  onSegmentChange,
  segments = [],
  segmentMenuMode = "select",
  segmentTriggerIcon,
  segmentTriggerLabel,
  filters = [],
  primaryAction,
  selection,
  sticky = true,
  flush = true,
  mobileOnly = false,
}: MobilePageToolbarProps) {
  const searchRef = useRef<HTMLInputElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const raised = useRaisedWhenStuck(barRef, sticky);
  const isSelecting = !!selection && selection.count > 0;
  const isNavigate = segmentMenuMode === "navigate";
  const isToggle = segmentMenuMode === "toggle";

  const activeSegment = segments.find((s) => s.id === segment) ?? segments[0];

  // ─── Toggle mode ────────────────────────────────────────────────
  // Two segments only. Tap → switch to the OTHER one. No popover.
  const toggleTarget = isToggle ? segments.find((s) => s.id !== segment) : undefined;

  const handleToggleClick = () => {
    if (toggleTarget && onSegmentChange) onSegmentChange(toggleTarget.id);
  };

  // ─── Select / Navigate modes (popover-based) ─────────────────────
  const popoverTriggerIcon = isNavigate ? (segmentTriggerIcon ?? activeSegment?.icon) : activeSegment?.icon;

  const popoverOptions: FilterOption[] = isNavigate
    ? segments.filter((s) => s.id !== segment).map((s) => ({ label: s.label, value: s.id }))
    : segments.map((s) => ({ label: s.label, value: s.id }));

  // ✅ Popover segment is ONLY rendered in select / navigate mode.
  //    In toggle mode, the toggle button is the only segment control.
  const showPopoverSegment = isToggle ? false : isNavigate ? popoverOptions.length > 0 : segments.length > 1;

  const showToggleSegment = isToggle && !!toggleTarget && !!segmentTriggerIcon;

  // ✅ The grouped cluster (segment + filters) only renders when there's
  //    at least one control to put in it. When segment is omitted and there
  //    are no filters, the search just takes the full row.
  const showCluster = showToggleSegment || showPopoverSegment || filters.length > 0;

  // data-selection-zone: a press here doesn't end select mode.
  // The primary action sits under the pinned bar and scrolls away with the list.
  // !mb-0: a space-y parent must not push it away from the bar.
  return (
    <>
      <div
        ref={barRef}
        className={`${
          sticky
            ? `sticky top-0 z-20 -mx-4 px-4 sm:-mx-6 sm:px-6 py-2.5 bg-bg/90 backdrop-blur-xl border-b transition-[border-color,box-shadow] duration-200 ${
                raised
                  ? "border-surface-border shadow-[0_8px_16px_-12px_color-mix(in_srgb,var(--color-scrim)_25%,transparent)]"
                  : "border-transparent"
              }`
            : ""
        } ${sticky && flush ? "-mt-4" : ""} ${mobileOnly ? "md:hidden" : ""} ${primaryAction && !isSelecting ? "!mb-0" : ""}`}
        data-selection-zone
      >
        {isSelecting && selection ? (
          <SelectionBar selection={selection} />
        ) : (
          /* ── Row 1: Search + grouped segment/filters ─────────────── */
          <div className="flex items-center gap-2">
            {/* Search — flex-1, its own inset container */}
            <div className="group relative flex-1 min-w-0">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-ink-subtle)] pointer-events-none transition-colors group-hover:text-[var(--color-ink-muted)] group-focus-within:text-[var(--color-primary)]"
                aria-hidden="true"
              />
              <input
                ref={searchRef}
                type="text"
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                onFocus={onSearchFocus}
                onBlur={onSearchBlur}
                placeholder={searchPlaceholder}
                className="w-full h-10 pl-9 pr-9 rounded-ui border border-[var(--color-surface-border)] bg-[var(--color-surface)] text-[var(--color-ink)] placeholder-[var(--color-ink-subtle)] hover:border-[var(--color-primary)]/40 focus:ring-2 focus:ring-[var(--color-primary)]/20 focus:border-[var(--color-primary)] outline-none transition-[border-color,box-shadow] duration-200 text-sm"
              />
              {search && (
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    onSearchChange("");
                    searchRef.current?.blur();
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 rounded-ui text-[var(--color-ink-subtle)] hover:text-[var(--color-ink)] transition-all"
                  aria-label="Clear search"
                >
                  <X size={13} aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Grouped cluster — segment + filters (omitted when neither is present) */}
            {showCluster && (
              <div className="flex items-center h-10 px-1 rounded-ui border border-[var(--color-surface-border)] bg-[var(--color-surface)] flex-shrink-0">
                {/* Toggle segment — direct-switch icon button (no popover) */}
                {showToggleSegment && toggleTarget && segmentTriggerIcon && (
                  <>
                    <ToggleSegmentButton
                      icon={segmentTriggerIcon}
                      label={segmentTriggerLabel ?? `Switch to ${toggleTarget.label}`}
                      onClick={handleToggleClick}
                    />
                    {filters.length > 0 && <FadeSeparator />}
                  </>
                )}

                {/* Popover segment — navigate / select modes ONLY */}
                {showPopoverSegment && (
                  <>
                    <FilterDropdown
                      filterId="segment"
                      label="View"
                      options={popoverOptions}
                      value={isNavigate ? null : (segment ?? null)}
                      onChange={(value) => {
                        if (value && onSegmentChange) onSegmentChange(value);
                      }}
                      icon={popoverTriggerIcon}
                      allowClear={false}
                      variant="ghost"
                    />
                    {filters.length > 0 && <FadeSeparator />}
                  </>
                )}

                {/* Filters */}
                {filters.map((filter, index) => (
                  <div key={filter.id} className="flex items-center">
                    <FilterDropdown
                      filterId={filter.id}
                      label={filter.label}
                      options={filter.options}
                      value={filter.value}
                      onChange={filter.onChange}
                      icon={filter.icon}
                      allowClear={filter.allowClear ?? true}
                      variant="ghost"
                      footerAction={filter.footerAction}
                    />
                    {index < filters.length - 1 && <FadeSeparator />}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── Row 2: Primary action — full width, not pinned ─────────── */}
      {primaryAction && !isSelecting && <div className={mobileOnly ? "md:hidden" : undefined}>{primaryAction}</div>}
    </>
  );
}

/* ──────────────────────────────────────────────────────────────────────
   Pinned bar: a hairline and soft shadow appear once the list scrolls
   under it, like native apps.
────────────────────────────────────────────────────────────────────── */

function useRaisedWhenStuck(ref: React.RefObject<HTMLElement>, enabled: boolean) {
  const [raised, setRaised] = useState(false);
  useEffect(() => {
    const bar = ref.current;
    if (!enabled || !bar) return;
    let scroller: HTMLElement | null = bar.parentElement;
    while (scroller && !/(auto|scroll)/.test(getComputedStyle(scroller).overflowY)) {
      scroller = scroller.parentElement;
    }
    const target: HTMLElement | Window = scroller ?? window;
    const check = () => {
      const top = scroller ? scroller.getBoundingClientRect().top : 0;
      const scrolled = scroller ? scroller.scrollTop > 0 : window.scrollY > 0;
      setRaised(scrolled && bar.getBoundingClientRect().top <= top + 1);
    };
    check();
    target.addEventListener("scroll", check, { passive: true });
    return () => target.removeEventListener("scroll", check);
  }, [ref, enabled]);
  return raised;
}

/* ──────────────────────────────────────────────────────────────────────
   Select mode — "N selected" and the bulk actions
────────────────────────────────────────────────────────────────────── */

function SelectionBar({ selection }: { selection: ToolbarSelection }) {
  return (
    <div className="flex items-center justify-between gap-2 h-10">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={selection.onClear}
          className="w-8 h-8 rounded-ui flex items-center justify-center text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-hover)] transition-colors"
          aria-label="Clear selection"
        >
          <X size={16} aria-hidden="true" />
        </button>
        <span className="text-sm font-bold text-[var(--color-ink)] tabular-nums">{selection.count} selected</span>
      </div>

      <div className="flex items-center gap-1">
        {selection.actions.map(({ label, icon: Icon, onClick, primary }) => (
          <button
            key={label}
            type="button"
            onClick={onClick}
            title={label}
            aria-label={label}
            className={`w-9 h-9 rounded-ui flex items-center justify-center transition-colors ${
              primary
                ? "text-[var(--color-primary)] hover:bg-[var(--color-primary)]/10"
                : "text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-ink)]"
            }`}
          >
            <Icon size={16} aria-hidden="true" />
          </button>
        ))}
      </div>
    </div>
  );
}

/* ──────────────────────────────────────────────────────────────────────
   Toggle segment — direct-switch icon button (no popover)
────────────────────────────────────────────────────────────────────── */

function ToggleSegmentButton({
  icon: Icon,
  label,
  onClick,
}: {
  icon: React.ElementType;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className="w-9 h-9 rounded-ui flex items-center justify-center text-[var(--color-ink-muted)] hover:bg-[var(--color-primary)]/10 hover:text-[var(--color-ink)] active:bg-[var(--color-primary)]/15 transition-all flex-shrink-0"
    >
      <Icon size={15} aria-hidden="true" />
    </button>
  );
}

/* ──────────────────────────────────────────────────────────────────────
   Fade separator
────────────────────────────────────────────────────────────────────── */

function FadeSeparator() {
  return (
    <span
      aria-hidden="true"
      className="w-px h-5 mx-0.5 bg-gradient-to-b from-transparent via-[var(--color-surface-border)] to-transparent flex-shrink-0"
    />
  );
}
