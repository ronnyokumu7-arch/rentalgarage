// src/components/financials/shared/PremiumEntitySelector.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  MagnifyingGlass as Search,
  CircleNotch as Loader2,
  WarningCircle as AlertCircle,
  CaretDown as ChevronDown,
} from "@phosphor-icons/react/ssr";
import { useEntitySelector } from "@/hooks/financials/useEntitySelector";

interface PremiumEntitySelectorProps<T> {
  fetcher: () => Promise<T[]>;
  // ✅ FIXED: Changed from (keyof T)[] to string[] to allow nested keys
  searchKeys: string[];
  placeholder: string;
  emptyMessage: string;
  renderEntityCard: (entity: T) => React.ReactNode;
  selectedId: number | null;
  onSelect: (id: number | null) => void;
  // ✅ NEW: Pass the full entity object to the parent
  onSelectEntity?: (entity: T | null) => void;
  label: string;
  required?: boolean;
}

export default function PremiumEntitySelector<T>({
  fetcher,
  searchKeys,
  placeholder,
  emptyMessage,
  renderEntityCard,
  selectedId,
  onSelect,
  onSelectEntity, // ✅ NEW
  label,
  required = false,
}: PremiumEntitySelectorProps<T>) {
  const [isOpen, setIsOpen] = useState(false);
  const [dropdownPosition, setDropdownPosition] = useState<{
    top: number;
    left: number;
    width: number;
    maxHeight: number;
    opensAbove: boolean;
  } | null>(null);
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { data, loading, hasError, search, setSearch, filteredData, refetch } = useEntitySelector<T>({
    fetcher,
    searchKeys,
  });

  useEffect(() => {
    if (!isOpen) {
      setDropdownPosition(null);
      return;
    }

    const updatePosition = () => {
      const trigger = triggerRef.current;
      if (!trigger) return;

      setPortalTarget(trigger.closest<HTMLElement>("[data-overlay-layer]") ?? document.body);
      const bounds = trigger.getBoundingClientRect();
      const viewportMargin = 8;
      const gap = 8;
      const viewportTop = window.visualViewport?.offsetTop ?? 0;
      const viewportHeight = window.visualViewport?.height ?? window.innerHeight;
      const desiredHeight = window.innerWidth < 640 ? viewportHeight * 0.45 : 280;
      const availableBelow = viewportTop + viewportHeight - bounds.bottom - gap - viewportMargin;
      const availableAbove = bounds.top - viewportTop - gap - viewportMargin;
      const opensAbove = availableBelow < Math.min(desiredHeight, 180) && availableAbove > availableBelow;
      const maxHeight = Math.max(0, Math.min(desiredHeight, opensAbove ? availableAbove : availableBelow));
      const width = Math.min(bounds.width, window.innerWidth - viewportMargin * 2);
      const left = Math.min(Math.max(viewportMargin, bounds.left), window.innerWidth - width - viewportMargin);

      setDropdownPosition({
        top: opensAbove ? bounds.top - gap : bounds.bottom + gap,
        left,
        width,
        maxHeight,
        opensAbove,
      });
    };

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (triggerRef.current?.contains(target) || dropdownRef.current?.contains(target)) return;
      setIsOpen(false);
    };

    updatePosition();
    window.addEventListener("resize", updatePosition);
    document.addEventListener("scroll", updatePosition, true);
    document.addEventListener("pointerdown", handlePointerDown);
    window.visualViewport?.addEventListener("resize", updatePosition);
    window.visualViewport?.addEventListener("scroll", updatePosition);

    return () => {
      window.removeEventListener("resize", updatePosition);
      document.removeEventListener("scroll", updatePosition, true);
      document.removeEventListener("pointerdown", handlePointerDown);
      window.visualViewport?.removeEventListener("resize", updatePosition);
      window.visualViewport?.removeEventListener("scroll", updatePosition);
    };
  }, [isOpen]);

  const selectedEntity = data.find((item) => {
    const itemId = (item as any).id ?? (item as any).booking_id;
    return itemId === selectedId;
  });

  const inputClass =
    "w-full px-4 py-3 rounded-ui border border-[var(--color-surface-border)] bg-[var(--color-surface)] text-[var(--color-ink)] placeholder-[var(--color-ink-subtle)] focus:ring-2 focus:ring-[var(--color-primary)]/20 focus:border-[var(--color-primary)] outline-none transition-all duration-200 text-sm";
  const labelClass = "block text-2xs font-bold uppercase tracking-wider text-[var(--color-ink-muted)] mb-2";

  return (
    <div className="relative">
      <label className={labelClass}>
        {label} {required && <span className="text-[var(--color-danger)]">*</span>}
      </label>

      {/* Trigger Button */}
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          setIsOpen((open) => !open);
          if (!isOpen && hasError) void refetch();
        }}
        aria-expanded={isOpen}
        className={`${inputClass} flex items-center justify-between text-left cursor-pointer`}
      >
        {selectedEntity ? (
          renderEntityCard(selectedEntity)
        ) : (
          <span className="text-[var(--color-ink-muted)]">{placeholder}</span>
        )}
        <ChevronDown
          size={16}
          className={`flex-shrink-0 text-[var(--color-ink-subtle)] transition-transform ${isOpen ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>

      {isOpen &&
        dropdownPosition &&
        portalTarget &&
        createPortal(
          <div
            ref={dropdownRef}
            className="fixed z-[10001] flex flex-col overflow-hidden rounded-ui border border-[var(--color-surface-border)] bg-[var(--color-surface)] shadow-[var(--shadow-xl)] animate-in fade-in zoom-in-95 animate-duration-200"
            style={{
              top: dropdownPosition.top,
              left: dropdownPosition.left,
              width: dropdownPosition.width,
              maxHeight: dropdownPosition.maxHeight,
              transform: dropdownPosition.opensAbove ? "translateY(-100%)" : undefined,
            }}
          >
            {/* Search Input */}
            <div className="shrink-0 border-b border-[var(--color-surface-border)] p-3">
              <div className="relative">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-ink-subtle)]"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search..."
                  className="w-full pl-9 pr-3 py-2 rounded-ui bg-[var(--color-surface-hover)] text-[var(--color-ink)] text-sm placeholder-[var(--color-ink-subtle)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20"
                />
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain custom-scrollbar p-2 space-y-1">
              {loading ? (
                <div className="flex items-center justify-center py-6 text-[var(--color-ink-muted)]">
                  <Loader2 size={20} className="animate-spin mr-2" aria-hidden="true" />
                  <span className="text-sm">Loading...</span>
                </div>
              ) : hasError ? (
                <div className="flex flex-col items-center justify-center gap-2 py-6 text-center">
                  <AlertCircle size={20} className="text-[var(--color-danger-text)]" aria-hidden="true" />
                  <p className="text-sm text-[var(--color-ink-muted)]">
                    Couldn&apos;t load the list. Check your connection and try again.
                  </p>
                  <button
                    type="button"
                    onClick={() => void refetch()}
                    className="rounded-ui px-3 py-2 text-sm font-semibold text-[var(--color-primary)] hover:bg-[var(--color-surface-hover)]"
                  >
                    Try again
                  </button>
                </div>
              ) : filteredData.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-6 text-center">
                  <AlertCircle size={20} className="text-[var(--color-ink-subtle)] mb-2" aria-hidden="true" />
                  <p className="text-sm text-[var(--color-ink-muted)]">{emptyMessage}</p>
                </div>
              ) : (
                filteredData.map((entity) => {
                  const entityId = (entity as any).id ?? (entity as any).booking_id;
                  const isSelected = entityId === selectedId;
                  return (
                    <button
                      key={entityId}
                      type="button"
                      onClick={() => {
                        onSelect(entityId);
                        // ✅ NEW: Pass the full entity object to the parent
                        if (onSelectEntity) {
                          onSelectEntity(entity);
                        }
                        setIsOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 p-3 rounded-ui transition-all ${
                        isSelected
                          ? "bg-[var(--color-primary)]/5 border border-[var(--color-primary)]/20"
                          : "hover:bg-[var(--color-surface-hover)] border border-transparent"
                      }`}
                    >
                      {renderEntityCard(entity)}
                    </button>
                  );
                })
              )}
            </div>
          </div>,
          portalTarget
        )}
    </div>
  );
}
