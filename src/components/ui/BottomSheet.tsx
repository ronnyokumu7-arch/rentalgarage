// src/components/ui/BottomSheet.tsx
// A phone sheet that slides up from the bottom over a dimmed page: a grab bar,
// a close button and a scrolling body. Tap the dim area or press Esc to close.
//   <BottomSheet open={open} onClose={close} label="Mazda CX-5">…</BottomSheet>
"use client";

import type { ReactNode } from "react";
import { X } from "@phosphor-icons/react/ssr";
import OverlayPortal from "@/components/ui/OverlayPortal";

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  /** What screen readers announce for the sheet. */
  label: string;
  children: ReactNode;
}

export default function BottomSheet({ open, onClose, label, children }: BottomSheetProps) {
  if (!open) return null;
  return (
    <OverlayPortal onClose={onClose}>
      <div
        className="fixed inset-0 bg-scrim/60 animate-in fade-in animate-duration-200"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className="fixed inset-x-0 bottom-0 flex max-h-[92svh] flex-col rounded-t-ui border-t border-surface-border bg-surface shadow-[0_-20px_60px_color-mix(in_srgb,var(--color-scrim)_30%,transparent)] animate-in slide-in-from-bottom animate-duration-300"
      >
        <div className="relative flex shrink-0 justify-center pb-2 pt-3">
          <span aria-hidden="true" className="h-1.5 w-12 rounded-full bg-surface-border" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute right-3 top-2 rounded-full p-2 text-ink-muted transition-colors hover:bg-surface-hover active:scale-95"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="overflow-y-auto overscroll-contain px-4 pb-[calc(env(safe-area-inset-bottom,0px)+20px)]">
          {children}
        </div>
      </div>
    </OverlayPortal>
  );
}
