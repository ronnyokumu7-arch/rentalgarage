"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";

interface AnchoredDropdownProps {
  open: boolean;
  anchorRef: RefObject<HTMLElement>;
  onClose: () => void;
  children: ReactNode;
}

interface DropdownPosition {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
}

const MAX_DROPDOWN_HEIGHT = 320;
const VIEWPORT_GUTTER = 8;

/** Renders a picker menu in its overlay layer so scroll containers cannot clip it. */
export default function AnchoredDropdown({
  open,
  anchorRef,
  onClose,
  children,
}: AnchoredDropdownProps) {
  const dropdownRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  const [position, setPosition] = useState<DropdownPosition | null>(null);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) {
      setPosition(null);
      return;
    }

    const updatePosition = () => {
      const anchor = anchorRef.current;
      if (!anchor) return;

      const rect = anchor.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom - VIEWPORT_GUTTER * 2;
      const spaceAbove = rect.top - VIEWPORT_GUTTER * 2;
      const openAbove = spaceBelow < 200 && spaceAbove > spaceBelow;
      const availableHeight = Math.max(120, openAbove ? spaceAbove : spaceBelow);
      const maxHeight = Math.min(MAX_DROPDOWN_HEIGHT, availableHeight);
      const left = Math.min(
        Math.max(VIEWPORT_GUTTER, rect.left),
        Math.max(VIEWPORT_GUTTER, window.innerWidth - rect.width - VIEWPORT_GUTTER),
      );

      setPosition({
        top: openAbove
          ? Math.max(VIEWPORT_GUTTER, rect.top - maxHeight - VIEWPORT_GUTTER)
          : rect.bottom + VIEWPORT_GUTTER,
        left,
        width: Math.min(rect.width, window.innerWidth - VIEWPORT_GUTTER * 2),
        maxHeight,
      });
    };

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (
        target instanceof Node &&
        !anchorRef.current?.contains(target) &&
        !dropdownRef.current?.contains(target)
      ) {
        onCloseRef.current();
      }
    };

    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    document.addEventListener("pointerdown", handlePointerDown, true);

    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
      document.removeEventListener("pointerdown", handlePointerDown, true);
    };
  }, [anchorRef, open]);

  if (!open || !position || typeof document === "undefined") return null;

  const overlayLayer = anchorRef.current?.closest<HTMLElement>("[data-overlay-layer]");
  const portalTarget = overlayLayer ?? document.body;

  return createPortal(
    <div
      ref={dropdownRef}
      className="fixed z-[11001] overflow-y-auto overscroll-contain rounded-xl border border-[var(--color-surface-border)] bg-[var(--color-surface)] shadow-xl"
      style={{
        top: position.top,
        left: position.left,
        width: position.width,
        maxHeight: position.maxHeight,
      }}
    >
      {children}
    </div>,
    portalTarget,
  );
}
