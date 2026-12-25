// src/components/ui/ContextMenu.tsx
// An action menu that opens exactly where the pointer was (row click or right-click).
// It renders hidden, measures itself, then places itself before the first paint: no guessing, no jump.
// Near the right or bottom edge it flips; if it is taller than the window it scrolls.
"use client";

import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ElementType } from "react";
import { createPortal } from "react-dom";

export interface ContextMenuItem {
  label: string;
  icon?: ElementType;
  onSelect: () => void;
  variant?: "default" | "primary" | "danger";
  disabled?: boolean;
  /** Draw a divider above this item. */
  separator?: boolean;
}

interface ContextMenuProps {
  /** Viewport point to open at; null keeps the menu closed. */
  point: { x: number; y: number } | null;
  items: ContextMenuItem[];
  onClose: () => void;
  label?: string;
  /** Pointer presses inside elements matching this selector don't count as "outside" (e.g. the row that opened it). */
  ignoreSelector?: string;
  /** "end": the menu's right edge sits at the point (for menus opened from a button on the right). */
  align?: "start" | "end";
}

const GUTTER = 8;

interface Placement {
  left: number;
  top: number;
  maxHeight?: number;
  origin: string;
}

function place(
  point: { x: number; y: number },
  width: number,
  height: number,
  align: "start" | "end" = "start"
): Placement {
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  const fitsRight =
    align === "end" ? point.x - width < GUTTER && point.x + width + GUTTER <= vw : point.x + width + GUTTER <= vw;
  const rawLeft = fitsRight ? point.x : point.x - width;
  const left = Math.min(Math.max(GUTTER, rawLeft), Math.max(GUTTER, vw - width - GUTTER));

  const roomBelow = vh - point.y - GUTTER;
  const roomAbove = point.y - GUTTER;
  let top: number;
  let maxHeight: number | undefined;
  let up = false;
  if (height <= roomBelow) {
    top = point.y;
  } else if (height <= roomAbove) {
    top = point.y - height;
    up = true;
  } else if (roomBelow >= roomAbove) {
    top = point.y;
    maxHeight = roomBelow;
  } else {
    top = GUTTER;
    maxHeight = roomAbove;
    up = true;
  }

  return { left, top, maxHeight, origin: `${up ? "bottom" : "top"} ${fitsRight ? "left" : "right"}` };
}

const ITEM_TONE = {
  default: "text-ink-primary hover:bg-surface-hover focus-visible:bg-surface-hover",
  primary: "text-primary hover:bg-primary/10 focus-visible:bg-primary/10",
  danger: "text-danger-text hover:bg-danger-bg focus-visible:bg-danger-bg",
};

export default function ContextMenu({
  point,
  items,
  onClose,
  label = "Actions",
  ignoreSelector,
  align = "start",
}: ContextMenuProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [placement, setPlacement] = useState<Placement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Measure, then place, before the browser paints.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!point || !el) {
      setPlacement(null);
      return;
    }
    setPlacement(place(point, el.offsetWidth, el.scrollHeight, align));
  }, [point, items.length, align]);

  // Focus the first usable item once placed, so the keyboard works straight away.
  useEffect(() => {
    if (!placement) return;
    ref.current?.querySelector<HTMLButtonElement>("[role=menuitem]:not(:disabled)")?.focus({ preventScroll: true });
  }, [placement]);

  useEffect(() => {
    if (!point) return;
    const close = () => onCloseRef.current();
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Element | null;
      if (!target) return;
      if (ref.current?.contains(target)) return;
      if (ignoreSelector && target.closest(ignoreSelector)) return;
      close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
        return;
      }
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      const buttons = [...(ref.current?.querySelectorAll<HTMLButtonElement>("[role=menuitem]:not(:disabled)") ?? [])];
      if (buttons.length === 0) return;
      e.preventDefault();
      const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
      const next = e.key === "ArrowDown" ? (at + 1) % buttons.length : (at - 1 + buttons.length) % buttons.length;
      buttons[next].focus();
    };
    const onScroll = (e: Event) => {
      if (ref.current && e.target instanceof Node && ref.current.contains(e.target)) return;
      close();
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", close);
    window.addEventListener("blur", close);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", close);
      window.removeEventListener("blur", close);
    };
  }, [point, ignoreSelector]);

  if (!point || typeof document === "undefined") return null;

  return createPortal(
    <div
      ref={ref}
      role="menu"
      aria-label={label}
      onContextMenu={(e) => e.preventDefault()}
      className={`fixed z-[9999] w-max min-w-[200px] max-w-[300px] p-1 overflow-y-auto rounded-ui border border-surface-border bg-surface shadow-[var(--shadow-dropdown)] ${
        placement ? "animate-menu-in" : "invisible"
      }`}
      style={{
        left: placement?.left ?? 0,
        top: placement?.top ?? 0,
        maxHeight: placement?.maxHeight,
        transformOrigin: placement?.origin,
      }}
    >
      {items.map((item, index) => (
        <Fragment key={`${item.label}-${index}`}>
          {item.separator && index > 0 && <div className="h-px bg-surface-border my-1 -mx-1" role="separator" />}
          <button
            type="button"
            role="menuitem"
            disabled={item.disabled}
            onClick={(e) => {
              e.stopPropagation();
              onCloseRef.current();
              item.onSelect();
            }}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-ui text-sm font-medium text-left whitespace-nowrap cursor-pointer outline-none transition-colors duration-150 disabled:text-ink-subtle disabled:cursor-not-allowed disabled:hover:bg-transparent ${
              ITEM_TONE[item.variant ?? "default"]
            }`}
          >
            {item.icon && <item.icon size={16} className="flex-shrink-0" aria-hidden="true" />}
            <span className="truncate">{item.label}</span>
          </button>
        </Fragment>
      ))}
    </div>,
    document.body
  );
}
