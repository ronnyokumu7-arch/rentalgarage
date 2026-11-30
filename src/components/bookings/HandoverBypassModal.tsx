// src/components/bookings/HandoverBypassModal.tsx
"use client";

import { WarningCircle as AlertCircle, CircleNotch as Loader2, Car } from "@phosphor-icons/react/ssr";
import Modal from "@/components/ui/Modal";
import type { Booking } from "@/lib/types";

interface HandoverBypassModalProps {
  open: boolean;
  onClose: () => void;
  booking: Booking | null;
  onConfirmBypass: (bookingId: number) => void;
  isLoading: boolean;
}

export default function HandoverBypassModal({
  open,
  onClose,
  booking,
  onConfirmBypass,
  isLoading,
}: HandoverBypassModalProps) {
  if (!booking) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Start Trip Without Handover?"
      subtitle={`Booking ${booking.booking_number || ""}`}
      size="md"
    >
      <div className="space-y-6">
        {/* Warning Banner */}
        <div className="flex gap-4 p-4 rounded-xl bg-amber-500/10 border border-amber-500/20">
          <div className="shrink-0">
            <AlertCircle size={24} className="text-amber-500" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <p className="text-sm font-semibold text-amber-700 dark:text-amber-400">
              Handover Checklist Not Signed
            </p>
            <p className="text-xs text-amber-600 dark:text-amber-300/80 leading-relaxed">
              The vehicle handover checklist hasn't been signed yet. Starting the trip now will bypass this step and immediately mark the vehicle as rented.
            </p>
            <p className="text-xs text-amber-600 dark:text-amber-300/80 leading-relaxed">
              You can still complete the handover checklist later, but the trip will be considered active.
            </p>
          </div>
        </div>

        {/* Booking Summary */}
        <div className="p-4 rounded-xl bg-[var(--color-surface-hover)] border border-[var(--color-surface-border)] space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-[var(--color-ink-muted)]">Client:</span>
            <span className="font-semibold text-[var(--color-ink)]">
              {booking.client_name || booking.client?.full_name || "Unknown"}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-[var(--color-ink-muted)]">Vehicle:</span>
            <span className="font-semibold text-[var(--color-ink)]">
              {booking.vehicle_name || booking.vehicle?.plate_number || "Unknown"}
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-[var(--color-surface-border)]">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="px-5 py-2.5 rounded-xl text-sm font-semibold text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-hover)] transition-all"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirmBypass(booking.id)}
            disabled={isLoading}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] transition-all disabled:opacity-50"
          >
            {isLoading ? (
              <Loader2 size={14} className="animate-spin" aria-hidden="true" />
            ) : (
              <Car size={14} aria-hidden="true" />
            )}
            {isLoading ? "Starting Trip..." : "Start Trip Anyway"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
