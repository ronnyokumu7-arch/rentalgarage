// src/components/dashboard/WidgetParts.tsx
// The pieces the Dashboard side widgets share (Recent Activity, Needs Attention),
// so they look the same: the header (icon, title, subtitle), the measured list
// (three cards and half of the fourth, then it scrolls) and the footer tabs.
"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { Icon } from "@phosphor-icons/react";

export function WidgetHeader({
  icon: HeaderIcon,
  title,
  subtitle,
  live = false,
  aside,
}: {
  icon: Icon;
  title: string;
  subtitle: string;
  /** The small pulsing dot after the title. */
  live?: boolean;
  /** Something on the right, e.g. a count. */
  aside?: ReactNode;
}) {
  return (
    <header className="flex items-center gap-3.5 border-b border-surface-border px-5 py-3.5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-ui bg-primary-muted text-primary-text">
        <HeaderIcon size={18} aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <h3 className="flex items-center gap-1.5 text-sm font-semibold tracking-tight text-ink-primary">
          {title}
          {live && <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" aria-hidden="true" />}
        </h3>
        <span className="block truncate text-xs text-ink-muted">{subtitle}</span>
      </span>
      {aside}
    </header>
  );
}

/** Cards fully in view before the list scrolls; the next one shows half. */
const FULL_CARDS = 3;

/** A list that shows three cards and half of the fourth (so it's clear there's more), then scrolls. */
export function MeasuredList({ children, count }: { children: ReactNode; count: number }) {
  const listRef = useRef<HTMLDivElement>(null);
  const [maxHeight, setMaxHeight] = useState<number | null>(null);

  // Height = down to the middle of the fourth card, measured (cards differ in height).
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const measure = () => {
      const next = list.children[FULL_CARDS] as HTMLElement | undefined;
      setMaxHeight(next ? next.offsetTop + next.offsetHeight / 2 : null);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    return () => observer.disconnect();
  }, [count]);

  return (
    <div
      className="relative overflow-y-auto overscroll-contain custom-scrollbar"
      style={maxHeight ? { maxHeight } : undefined}
    >
      <div ref={listRef} className="space-y-2 p-3">
        {children}
      </div>
    </div>
  );
}

export interface WidgetTab<T extends string> {
  id: T;
  label: string;
  icon: Icon;
  /** Shown after the label, e.g. how many items. */
  count?: number;
}

/** The segmented tabs in the widget footer. Labels hide on narrow cards; the count stays. */
export function WidgetTabs<T extends string>({
  tabs,
  active,
  onChange,
  label,
  alwaysShowLabels = false,
}: {
  tabs: WidgetTab<T>[];
  active: T;
  onChange: (id: T) => void;
  /** What the tabs choose, for screen readers ("Time range"). */
  label: string;
  /** Keep the names even on narrow cards (for two or three short tabs). */
  alwaysShowLabels?: boolean;
}) {
  return (
    <div className="@container border-t border-surface-border bg-surface-sunken/60 p-2">
      <div role="group" aria-label={label} className="flex items-center gap-1">
        {tabs.map(({ id, label: tabLabel, icon: TabIcon, count }) => {
          const isActive = active === id;
          // With counts the tabs size to their content, so a long name isn't cut off.
          const width = count !== undefined ? "flex-auto" : "flex-1";
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChange(id)}
              aria-pressed={isActive}
              aria-label={count !== undefined ? `${tabLabel}, ${count}` : undefined}
              title={tabLabel}
              className={`flex h-8 min-w-0 ${width} cursor-pointer items-center justify-center gap-1.5 rounded-ui px-2 text-xs font-semibold transition-[color,background-color,box-shadow] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 ${
                isActive
                  ? "bg-surface text-primary shadow-sm ring-1 ring-surface-border"
                  : "text-ink-muted hover:bg-surface hover:text-ink-primary"
              }`}
            >
              <TabIcon size={14} weight={isActive ? "bold" : "regular"} aria-hidden="true" className="shrink-0" />
              <span
                className={`truncate ${count !== undefined && !alwaysShowLabels ? "hidden @min-[400px]:inline" : ""}`}
              >
                {tabLabel}
              </span>
              {count !== undefined && <span className="font-sans opacity-70">{count}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
