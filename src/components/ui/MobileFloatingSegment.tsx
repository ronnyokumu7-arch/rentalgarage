// src/components/ui/MobileFloatingSegment.tsx
"use client";

import { useState, useEffect, useRef } from "react";
import { CarProfile as CarFront } from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";
import OverlayBackdrop from "./OverlayBackdrop";
import { FloatingButton, FloatingDock, floatingMenuItem, floatingPanel } from "./FloatingDock";

/* ──────────────────────────────────────────────────────────────────────
   Types
────────────────────────────────────────────────────────────────────── */

export interface FloatingSegmentItem {
  id: string;
  label: string;
  icon?: React.ElementType;
}

interface MobileFloatingSegmentProps {
  segments: FloatingSegmentItem[];
  active: string;
  onChange: (id: string) => void;
  /**
   * When set, the component behaves as a direct toggle:
   * tapping the trigger fires `onChange(toggleTarget)` immediately — no popover.
   * Use for two-segment contexts (Fleet mobile, Bookings mobile).
   * When not set, falls back to popover mode listing all other segments.
   */
  toggleTarget?: string;
  /** Trigger icon. Defaults to CarFront. */
  triggerIcon?: React.ElementType;
  /** Aria label. Defaults based on mode. */
  triggerAriaLabel?: string;
}

/* ──────────────────────────────────────────────────────────────────────
   Component
────────────────────────────────────────────────────────────────────── */

export default function MobileFloatingSegment({
  segments,
  active,
  onChange,
  toggleTarget,
  triggerIcon: TriggerIcon = CarFront,
  triggerAriaLabel,
}: MobileFloatingSegmentProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const isToggle = !!toggleTarget;

  // Popover destinations — everyone except the active tab
  const destinations = segments.filter((s) => s.id !== active);
  const toggleTargetSegment = segments.find((s) => s.id === toggleTarget);

  // Click-outside + Escape to close (popover mode only)
  useEffect(() => {
    if (!isOpen || isToggle) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen, isToggle]);

  // ─── Guard against no valid action ───────────────────────────────
  // Toggle mode needs a valid target. Popover mode needs at least one destination.
  if (isToggle) {
    if (!toggleTargetSegment) return null;
  } else {
    if (destinations.length === 0) return null;
  }

  const ariaLabel =
    triggerAriaLabel ?? (isToggle && toggleTargetSegment ? `Switch to ${toggleTargetSegment.label}` : "Switch view");

  const handleTriggerClick = () => {
    if (isToggle && toggleTarget) {
      // Direct switch — no popover
      onChange(toggleTarget);
    } else {
      setIsOpen((v) => !v);
    }
  };

  // Lives in the shared floating dock (same spot as every floating button, above
  // the phone's bottom bars). Phones only: wider screens show the page's tabs.
  return (
    <FloatingDock hiddenFrom="md">
      <div ref={containerRef} className="flex flex-col items-end gap-3">
        {/* Popover — only in non-toggle mode */}
        {!isToggle && isOpen && (
          <>
            {/* Touch backdrop for reliable outside-tap on mobile */}
            <OverlayBackdrop onDismiss={() => setIsOpen(false)} zIndexClassName="z-40" />
            <div role="menu" aria-label="Switch view" className={`relative z-50 w-56 ${floatingPanel}`}>
              {destinations.map((segment) => {
                const SegmentIcon = segment.icon;
                return (
                  <button
                    key={segment.id}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onChange(segment.id);
                      setIsOpen(false);
                    }}
                    className={`${floatingMenuItem} text-sm font-medium text-ink-primary`}
                  >
                    {SegmentIcon && <SegmentIcon size={18} className="shrink-0 text-primary" aria-hidden="true" />}
                    <span className="flex-1 text-left">{segment.label}</span>
                  </button>
                );
              })}
            </div>
          </>
        )}

        <FloatingButton
          variant="secondary"
          icon={TriggerIcon as Icon}
          label={ariaLabel}
          onClick={handleTriggerClick}
          hasMenu={!isToggle}
          expanded={isOpen}
        />
      </div>
    </FloatingDock>
  );
}
