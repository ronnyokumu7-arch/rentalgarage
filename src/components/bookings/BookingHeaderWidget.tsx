// src/components/bookings/BookingHeaderWidget.tsx
"use client";

import React, { useState } from "react";
import { 
  CheckCircle as CheckCircle2,
  Play, 
  Flag, 
  XCircle, 
  UserMinus as UserX,
  Archive, 
  ArrowCounterClockwise as RotateCcw,
  CircleNotch as Loader2,
  Calendar,
  ShieldCheck,
  Hash,
  StopCircle
} from "@phosphor-icons/react/ssr";
import { useBookingLifecycle } from "@/hooks/bookings/useBookingLifecycle";
import HandoverBypassModal from "@/components/bookings/HandoverBypassModal"; // ✅ NEW
import EndTripEarlyModal from "@/components/bookings/EndTripEarlyModal";
import { endsEarly } from "@/lib/bookings/earlyEnd";
import FloatingActionBar from "@/components/ui/FloatingActionBar";
import type { Booking } from "@/lib/types";

interface BookingHeaderWidgetProps {
  booking: Booking;
  onRefresh?: () => void;
}

export function BookingHeaderWidget({ booking, onRefresh }: BookingHeaderWidgetProps) {
  const {
    loadingAction,
    confirmBooking,
    activateBooking,
    completeBooking,
    cancelBooking,
    noShowBooking,
    archiveBooking,
    restoreBooking,
    // ✅ NEW: Destructure bypass modal state and handler
    showBypassModal,
    setShowBypassModal,
    confirmBypassAndActivate,
  } = useBookingLifecycle(booking, onRefresh);
  const [endingEarly, setEndingEarly] = useState(false);

  // Status Badge Styling Helper
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20";
      case "confirmed":
        return "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20";
      case "active":
        return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20";
      case "completed":
        return "bg-status-completed text-status-completed border-[var(--status-completed-border)]";
      case "cancelled":
      case "no_show":
        return "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20";
      default:
        return "bg-[var(--color-surface-hover)] text-[var(--color-ink-muted)] border-[var(--color-surface-border)]";
    }
  };

  const createdDate = new Date(booking.created_at).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <div className="space-y-4">
      {/* Top Unboxed Meta Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-1">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[var(--color-ink-muted)] flex items-center gap-1">
              <Hash size={12} className="text-[var(--color-primary)]" aria-hidden="true" />
              Booking
            </span>
            <span className="w-1 h-1 rounded-full bg-[var(--color-surface-border)]" />
            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              <ShieldCheck size={11} aria-hidden="true" /> Booking saved
            </span>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-black text-[var(--color-ink)] tracking-tight font-mono">
              #{booking.booking_number || booking.id}
            </h1>

            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-extrabold uppercase tracking-wider border shadow-xs ${getStatusBadge(
                  booking.status
                )}`}
              >
                {booking.status === "active" && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                )}
                {booking.status.replace("_", " ")}
              </span>

              {booking.is_archived && (
                <span className="px-2.5 py-1 rounded-xl text-xs font-bold uppercase tracking-wider bg-[var(--color-surface-hover)] text-[var(--color-ink-muted)] border border-[var(--color-surface-border)]">
                  Archived
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Timestamp Meta Tag */}
        <div className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-surface-border)] shadow-xs text-xs text-[var(--color-ink-muted)]">
          <Calendar size={14} className="text-[var(--color-primary)] shrink-0" aria-hidden="true" />
          <span>
            Booked on <strong className="text-[var(--color-ink)] font-mono">{createdDate}</strong>
          </span>
        </div>
      </div>

      {/* Floating lifecycle actions */}
      <FloatingActionBar>
          {/* PENDING -> Confirm / Cancel */}
          {booking.status === "pending" && (
            <>
              <button
                onClick={confirmBooking}
                disabled={!!loadingAction}
                aria-label="Confirm booking"
                title="Confirm booking"
                className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-blue-600 px-3.5 py-2.5 text-xs font-bold text-white shadow-md shadow-blue-500/10 transition-all hover:bg-blue-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 sm:px-4"
              >
                {loadingAction === "confirm" ? (
                  <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                ) : (
                  <CheckCircle2 size={15} aria-hidden="true" />
                )}
                <span>Confirm booking</span>
              </button>
              <button
                onClick={cancelBooking}
                disabled={!!loadingAction}
                aria-label="Cancel booking"
                title="Cancel booking"
                className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-600 transition-all hover:bg-rose-100 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 dark:border-rose-900 dark:bg-rose-950/30 dark:hover:bg-rose-900/40 sm:px-4"
              >
                {loadingAction === "cancel" ? (
                  <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                ) : (
                  <XCircle size={15} aria-hidden="true" />
                )}
                <span>Cancel booking</span>
              </button>
            </>
          )}

          {/* CONFIRMED -> Start Trip / No-Show / Cancel */}
          {booking.status === "confirmed" && (
            <>
              <button
                onClick={activateBooking}
                disabled={!!loadingAction}
                aria-label="Start trip"
                title="Start trip"
                className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-emerald-600 px-3.5 py-2.5 text-xs font-bold text-white shadow-md shadow-emerald-500/10 transition-all hover:bg-emerald-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 sm:px-4"
              >
                {loadingAction === "activate" ? (
                  <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                ) : (
                  <Play size={15} aria-hidden="true" />
                )}
                <span>Start trip</span>
              </button>
              <button
                onClick={noShowBooking}
                disabled={!!loadingAction}
                aria-label="Mark booking as no-show"
                title="Mark as no-show"
                className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-[var(--color-surface-border)] bg-[var(--color-surface-hover)] px-3.5 py-2.5 text-xs font-semibold text-[var(--color-ink-muted)] transition-all hover:text-[var(--color-ink)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 sm:px-4"
              >
                {loadingAction === "noShow" ? (
                  <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                ) : (
                  <UserX size={15} aria-hidden="true" />
                )}
                <span>No-show</span>
              </button>
              <button
                onClick={cancelBooking}
                disabled={!!loadingAction}
                aria-label="Cancel booking"
                title="Cancel booking"
                className="inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-rose-600 transition-all hover:bg-rose-50 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-rose-950/30 sm:px-4"
              >
                {loadingAction === "cancel" ? (
                  <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                ) : (
                  <XCircle size={15} aria-hidden="true" />
                )}
                <span>Cancel booking</span>
              </button>
            </>
          )}

          {/* ACTIVE -> Complete Trip */}
          {booking.status === "active" && (
            <button
              onClick={() => (endsEarly(booking) ? setEndingEarly(true) : completeBooking())}
              disabled={!!loadingAction}
              aria-label="Complete trip"
              title="Complete trip"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-purple-600 px-3.5 py-2.5 text-xs font-bold text-white shadow-md shadow-purple-500/10 transition-all hover:bg-purple-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 sm:px-4"
            >
              {loadingAction === "complete" ? (
                <Loader2 size={15} className="animate-spin" aria-hidden="true" />
              ) : (
                <Flag size={15} aria-hidden="true" />
              )}
              <span>Complete trip</span>
            </button>
          )}

          {/* ACTIVE -> End early, with a reason (car change, fault, ...) */}
          {booking.status === "active" && (
            <button
              type="button"
              onClick={() => setEndingEarly(true)}
              disabled={!!loadingAction}
              aria-label="End trip early"
              title="End trip early"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-[var(--color-surface-border)] bg-[var(--color-surface-hover)] px-3.5 py-2.5 text-xs font-semibold text-[var(--color-ink)] transition-all hover:text-[var(--color-danger)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 sm:px-4"
            >
              <StopCircle size={15} aria-hidden="true" />
              <span>End early</span>
            </button>
          )}

          {/* Archive / Restore Controls */}
          {booking.is_archived ? (
            <button
              onClick={restoreBooking}
              disabled={!!loadingAction}
                aria-label="Restore booking"
                title="Restore booking"
                className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-[var(--color-surface-border)] bg-[var(--color-surface-hover)] px-3.5 py-2.5 text-xs font-semibold text-[var(--color-ink)] transition-all hover:bg-[var(--color-surface-border)]/50 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 sm:px-4"
            >
              {loadingAction === "restore" ? (
                <Loader2 size={15} className="animate-spin" aria-hidden="true" />
              ) : (
                <RotateCcw size={15} aria-hidden="true" />
              )}
              <span>Restore booking</span>
            </button>
          ) : (
            booking.status !== "active" && (
              <button
                onClick={archiveBooking}
                disabled={!!loadingAction}
                aria-label="Archive booking"
                title="Archive booking"
                className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-[var(--color-surface-border)] bg-[var(--color-surface-hover)] px-3.5 py-2.5 text-xs font-semibold text-[var(--color-ink-muted)] transition-all hover:text-[var(--color-ink)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 sm:px-4"
              >
                {loadingAction === "archive" ? (
                  <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                ) : (
                  <Archive size={15} aria-hidden="true" />
                )}
                <span>Archive</span>
              </button>
            )
          )}
      </FloatingActionBar>

      {endingEarly && (
        <EndTripEarlyModal booking={booking} onClose={() => setEndingEarly(false)} onEnded={onRefresh} />
      )}

      {/* ✅ NEW: Safe Passage Bypass Modal */}
      <HandoverBypassModal
        open={showBypassModal}
        onClose={() => setShowBypassModal(false)}
        booking={booking}
        onConfirmBypass={() => confirmBypassAndActivate()}
        isLoading={loadingAction === "activate"}
      />
    </div>
  );
}

export default BookingHeaderWidget;
