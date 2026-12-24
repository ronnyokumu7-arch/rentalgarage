// src/components/ui/FilterDropdown.tsx
"use client";

import { useState, useEffect, useRef } from "react";
import { Funnel as Filter, Check, CaretDown as ChevronDown } from "@phosphor-icons/react/ssr";
import OverlayPortal from "./OverlayPortal";
import OverlayBackdrop from "./OverlayBackdrop";

export interface FilterOption {
  label: string;
  value: string;
  count?: number;
}

/** A command shown under the options, e.g. "New collection". */
export interface FilterFooterAction {
  label: string;
  icon?: React.ElementType;
  onClick: () => void;
}

interface FilterDropdownProps {
  filterId: string;
  label: string;
  options: FilterOption[];
  value: string | null;
  onChange: (value: string | null) => void;
  icon?: React.ElementType;
  /** When false, hides the "All X" reset option. Default: true. */
  allowClear?: boolean;
  /**
   * Trigger button style.
   * - "solid" (default): filled primary when active — desktop usage.
   * - "ghost": no border, no fill. Primary icon when active, hover tint only.
   */
  variant?: "solid" | "ghost";
  /** Optional command shown under the options. */
  footerAction?: FilterFooterAction;
}

/** "Status" → "Statuses", "Category" → "Categories", "Type" → "Types". */
const plural = (word: string) =>
  /s$/i.test(word) ? `${word}es` : /[^aeiou]y$/i.test(word) ? `${word.slice(0, -1)}ies` : `${word}s`;

export default function FilterDropdown({
  filterId,
  label,
  options,
  value,
  onChange,
  icon: CustomIcon,
  allowClear = true,
  variant = "solid",
  footerAction,
}: FilterDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{ top: number; right: number } | null>(null);
  const [mounted, setMounted] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const Icon = CustomIcon || Filter;

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      // The menu renders in a portal, so it sits outside `ref`; a press on an option isn't "outside".
      if (target.closest(`[data-dropdown-menu="${filterId}"]`)) return;
      if (ref.current && !ref.current.contains(target)) {
        setIsOpen(false);
        setMenuPos(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [filterId]);

  useEffect(() => {
    if (!isOpen) return;
    const close = () => {
      setIsOpen(false);
      setMenuPos(null);
    };
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [isOpen]);

  const activeOption = options.find((opt) => opt.value === value);
  const isActive = !!activeOption;

  const openMenu = () => {
    if (isOpen) {
      setIsOpen(false);
      setMenuPos(null);
      return;
    }
    const rect = triggerRef.current?.getBoundingClientRect();
    if (rect) {
      setMenuPos({ top: rect.bottom + 8, right: Math.max(8, window.innerWidth - rect.right) });
    }
    setIsOpen(true);
  };

  // ✅ STRICT HEIGHT LOCK: h-10 (40px) ensures perfect alignment with Search and CTA buttons.
  // No py-* classes are used here to prevent height conflicts.
  const triggerBase =
    "h-10 rounded-ui flex items-center transition-all border focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20";

  // ✅ Responsive layout: Icon-only on mobile (w-9), expands to show label on desktop (sm:w-auto)
  const triggerLayout = "w-9 justify-center px-0 sm:w-auto sm:justify-between sm:px-3 sm:gap-2";

  // ✅ Variant styling
  const triggerGhost = isActive
    ? "text-[var(--color-primary)] border-[var(--color-primary)]/30 bg-[var(--color-primary)]/10 hover:bg-[var(--color-primary)]/15"
    : "text-[var(--color-ink-muted)] border-transparent hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-ink)]";

  const triggerSolid = isActive
    ? "bg-[var(--color-primary)] text-white border-[var(--color-primary)]"
    : "bg-[var(--color-surface)] border-[var(--color-surface-border)] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:border-[var(--color-primary)]/40";

  const finalTriggerClass = `${triggerBase} ${triggerLayout} ${variant === "ghost" ? triggerGhost : triggerSolid}`;
  const displayLabel = isActive ? activeOption!.label : label;

  return (
    <div className="relative flex-shrink-0" ref={ref} data-filter-dropdown={filterId}>
      <button
        ref={triggerRef}
        type="button"
        onClick={openMenu}
        className={finalTriggerClass}
        title={isActive ? `${label}: ${activeOption?.label}` : `Filter by ${label.toLowerCase()}`}
        aria-label={`Filter by ${label.toLowerCase()}`}
        aria-haspopup="true"
        aria-expanded={isOpen}
      >
        <Icon size={15} className="flex-shrink-0" aria-hidden="true" />

        {/* ✅ Label visible on desktop, hidden on mobile to keep it compact */}
        <span className="hidden sm:inline text-xs sm:text-sm font-medium truncate">{displayLabel}</span>

        {/* ✅ Chevron visible on desktop */}
        <ChevronDown
          size={14}
          className={`hidden sm:block flex-shrink-0 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>

      {mounted && isOpen && menuPos && (
        <OverlayPortal
          onClose={() => {
            setIsOpen(false);
            setMenuPos(null);
          }}
          lockScroll={false}
        >
          <>
            <OverlayBackdrop
              onDismiss={() => {
                setIsOpen(false);
                setMenuPos(null);
              }}
              zIndexClassName="z-[9998]"
            />
            <div
              data-dropdown-menu={filterId}
              className="fixed z-[9999] w-56 bg-[var(--color-surface)] border border-[var(--color-surface-border)] rounded-ui shadow-[var(--shadow-dropdown)] overflow-hidden animate-in fade-in zoom-in-95 animate-duration-100"
              style={{ top: menuPos.top, right: menuPos.right }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="py-1 max-h-64 overflow-y-auto">
                {allowClear && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        onChange(null);
                        setIsOpen(false);
                        setMenuPos(null);
                      }}
                      className={`w-full flex items-center justify-between px-4 py-2.5 text-xs sm:text-sm font-medium transition-colors ${
                        value === null
                          ? "bg-[var(--color-primary)]/10 text-[var(--color-primary)]"
                          : "text-[var(--color-ink)] hover:bg-[var(--color-surface-hover)]"
                      }`}
                    >
                      <span>All {plural(label)}</span>
                      {value === null && <Check size={14} aria-hidden="true" />}
                    </button>
                    <div className="h-px bg-[var(--color-surface-border)]" />
                  </>
                )}

                {options.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => {
                      onChange(option.value);
                      setIsOpen(false);
                      setMenuPos(null);
                    }}
                    className={`w-full flex items-center justify-between px-4 py-2.5 text-xs sm:text-sm font-medium transition-colors ${
                      value === option.value
                        ? "bg-[var(--color-primary)]/10 text-[var(--color-primary)]"
                        : "text-[var(--color-ink)] hover:bg-[var(--color-surface-hover)]"
                    }`}
                  >
                    <span className="truncate">{option.label}</span>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {option.count !== undefined && (
                        <span
                          className={`text-2xs font-bold px-1.5 py-0.5 rounded-ui ${
                            value === option.value
                              ? "bg-[var(--color-primary)]/20 text-[var(--color-primary)]"
                              : "bg-[var(--color-surface-hover)] text-[var(--color-ink-muted)]"
                          }`}
                        >
                          {option.count}
                        </span>
                      )}
                      {value === option.value && <Check size={14} aria-hidden="true" />}
                    </div>
                  </button>
                ))}
              </div>

              {isActive && allowClear && (
                <div className="border-t border-[var(--color-surface-border)] p-2">
                  <button
                    type="button"
                    onClick={() => {
                      onChange(null);
                      setIsOpen(false);
                      setMenuPos(null);
                    }}
                    className="w-full flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[var(--color-danger-text)] hover:bg-[var(--color-danger-bg)] rounded-ui transition-colors"
                  >
                    Clear Filter
                  </button>
                </div>
              )}

              {footerAction && (
                <div className="border-t border-[var(--color-surface-border)] p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIsOpen(false);
                      setMenuPos(null);
                      footerAction.onClick();
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs sm:text-sm font-medium text-[var(--color-primary)] hover:bg-[var(--color-primary)]/10 rounded-ui transition-colors"
                  >
                    {footerAction.icon && <footerAction.icon size={14} aria-hidden="true" />}
                    {footerAction.label}
                  </button>
                </div>
              )}
            </div>
          </>
        </OverlayPortal>
      )}
    </div>
  );
}
