// src/components/bookings/booking_list/BookingStatusPill.tsx
"use client";

import {
  Car,
  CheckCircle,
  Clock,
  XCircle,
} from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";
import type { BookingStatus } from "@/lib/types";

/**
 * 3 labels × 5 color states, each with an icon:
 *   pending   → "Confirmed" (muted grey)   — awaiting confirmation
 *   confirmed → "Confirmed" (blue)         — confirmed
 *   active    → "Confirmed" (emerald)      — trip ongoing
 *   completed → "Completed" (neutral grey) — done (distinct from pending grey)
 *   cancelled → "Cancelled" (rose)         — cancelled
 */
const STYLES: Record<BookingStatus, { label: string; icon: Icon; cls: string }> = {
  pending: {
    label: "Confirmed",
    icon: Clock,
    cls: "bg-[var(--color-surface-hover)] text-[var(--color-ink-muted)] border-[var(--color-surface-border)]",
  },
  confirmed: {
    label: "Confirmed",
    icon: CheckCircle,
    cls: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
  },
  active: {
    label: "Confirmed",
    icon: Car,
    cls: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
  },
  completed: {
    label: "Completed",
    icon: CheckCircle,
    cls: "bg-neutral-500/10 text-neutral-700 dark:text-neutral-300 border-neutral-500/20",
  },
  cancelled: {
    label: "Cancelled",
    icon: XCircle,
    cls: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20",
  },
};

export default function BookingStatusPill({ status }: { status: BookingStatus }) {
  const s = STYLES[status] ?? STYLES.pending;
  const Icon = s.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${s.cls}`}
    >
      <Icon size={11} weight="bold" aria-hidden="true" />
      {s.label}
    </span>
  );
}
