// src/components/ui/PremiumTabSwitcher.tsx
"use client";

export interface TabItem {
  id: string;
  label: string;
  icon?: React.ElementType;
  hiddenOnMobile?: boolean;
}

interface PremiumTabSwitcherProps {
  tabs: TabItem[];
  activeTab: string;
  onTabChange: (tabId: string) => void;
  className?: string;
}

/**
 * Page sub-tabs, used app-wide. Same shape as the page header buttons
 * (e.g. Partners → Contract wording): fine border, rounded, semibold.
 * Hover lifts calmly (border warms, soft brand-tinted shadow, icon turns
 * brand colour); nothing moves. The selected tab has a faint brand tint and border.
 * Only colour, background, border and shadow transition.
 */
const TAB_BASE =
  "group inline-flex flex-1 sm:flex-none items-center justify-center gap-2 rounded-ui border px-4 py-2 text-sm font-semibold whitespace-nowrap cursor-pointer touch-manipulation transition-[color,background-color,border-color,box-shadow] duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30";
const TAB_IDLE =
  "border-surface-border text-ink-secondary hover:border-primary/30 hover:bg-surface hover:text-ink-primary hover:shadow-[var(--shadow-card-hover)]";
const TAB_ACTIVE = "border-primary/40 bg-primary/5 text-primary shadow-[var(--shadow-card)] ring-1 ring-primary/10";

export function PremiumTabSwitcher({ tabs, activeTab, onTabChange, className = "" }: PremiumTabSwitcherProps) {
  return (
    <div
      role="tablist"
      className={`flex w-full sm:w-auto flex-nowrap items-center gap-2 overflow-x-auto scrollbar-hide ${className}`}
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onTabChange(tab.id)}
            className={`${TAB_BASE} ${isActive ? TAB_ACTIVE : TAB_IDLE} ${tab.hiddenOnMobile ? "hidden md:inline-flex" : ""}`}
          >
            {Icon && (
              <Icon
                size={16}
                weight={isActive ? "bold" : "regular"}
                className={`shrink-0 transition-colors duration-200 ${
                  isActive ? "text-primary" : "text-ink-muted group-hover:text-primary"
                }`}
                aria-hidden="true"
              />
            )}
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

export default PremiumTabSwitcher;
