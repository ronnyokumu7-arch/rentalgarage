// src/components/fleet/share/SharePanel.tsx
// The frame around "Share this car" and "Share your catalogue": a sheet from
// the bottom on a phone, a centred window on a computer. Same content in both.
"use client";

import type { ReactNode } from "react";
import BottomSheet from "@/components/ui/BottomSheet";
import Modal from "@/components/ui/Modal";

interface SharePanelProps {
  open: boolean;
  onClose: () => void;
  title: string;
  intro: string;
  /** A centred window (computer) rather than a bottom sheet (phone). */
  desktop?: boolean;
  children: ReactNode;
}

export default function SharePanel({ open, onClose, title, intro, desktop, children }: SharePanelProps) {
  if (desktop) {
    return (
      <Modal open={open} onClose={onClose} title={title} subtitle={intro} size="md" presentation="centered">
        {open && children}
      </Modal>
    );
  }
  return (
    <BottomSheet open={open} onClose={onClose} label={title}>
      {open && (
        <div className="pb-2">
          <p className="font-display text-lg font-bold text-ink-primary">{title}</p>
          <p className="text-sm text-ink-muted">{intro}</p>
          {children}
        </div>
      )}
    </BottomSheet>
  );
}
