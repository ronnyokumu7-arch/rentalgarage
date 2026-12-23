"use client";

import { CheckCircle as CheckCircle2, CircleNotch as Loader2 } from "@phosphor-icons/react/ssr";
import type { PublicInvoiceView } from "@/lib/types";

interface PublicBookingConfirmationProps {
  invoice: PublicInvoiceView;
  isConfirming: boolean;
  onConfirm: () => void;
}

export default function PublicBookingConfirmation({
  invoice,
  isConfirming,
  onConfirm,
}: PublicBookingConfirmationProps) {
  if (invoice.status === "void") return null;
  const isPending = invoice.booking_status === "pending";
  const isConfirmed = invoice.booking_status === "confirmed";

  if (!isPending && !isConfirmed) return null;

  return (
    <section className="mt-6 rounded-ui border border-emerald-200 bg-emerald-50/70 p-4 sm:p-6" aria-live="polite">
      <div className="flex items-start gap-3">
        <span className="shrink-0 rounded-ui bg-emerald-100 p-2 text-emerald-700">
          <CheckCircle2 size={18} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-bold text-stone-900">Booking confirmation</h2>
          <p className="mt-1 text-xs leading-relaxed text-stone-600">
            {isConfirmed
              ? "Your booking is confirmed. You can review the invoice and payment details below."
              : "Ready to proceed? Confirm the booking here. This does not submit or confirm a payment."}
          </p>
          {isPending && (
            <button
              type="button"
              onClick={onConfirm}
              disabled={isConfirming}
              className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-ui bg-emerald-700 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              {isConfirming ? (
                <>
                  <Loader2 size={16} className="animate-spin" aria-hidden="true" /> Confirming booking…
                </>
              ) : (
                <>
                  <CheckCircle2 size={16} aria-hidden="true" /> Confirm booking
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
