// src/components/public-docs/PublicQuotationActions.tsx
"use client";

import {
  CheckCircle as CheckCircle2,
  ArrowClockwise as RotateCw,
  XCircle,
  CircleNotch as Loader2,
} from "@phosphor-icons/react/ssr";
import type { PublicInvoiceView } from "@/lib/types";

interface PublicQuotationActionsProps {
  invoice: PublicInvoiceView;
  isAccepting: boolean;
  isCancelling: boolean;
  onAccept: () => void;
  onOpenReschedule: () => void;
  onCancel: () => void;
}

export default function PublicQuotationActions({
  invoice,
  isAccepting,
  isCancelling,
  onAccept,
  onOpenReschedule,
  onCancel,
}: PublicQuotationActionsProps) {
  const isVoid = invoice.status === "void";
  // A chauffeur, airport or wedding booking has its own price: the agency changes its dates.
  const canReschedule = (invoice.service_type ?? "selfdrive") === "selfdrive";

  return (
    <div
      className="mt-6 p-4 sm:p-6 rounded-ui border border-[var(--color-primary-muted)] bg-[var(--color-primary-subtle)]"
    >
      <div className="flex items-start gap-3 mb-4">
        <div className="p-2 rounded-ui shrink-0 bg-[var(--color-primary-muted)]">
          <CheckCircle2 size={18} className="text-[var(--color-primary)]" aria-hidden="true" />
        </div>
        <div>
          <h4 className="text-sm font-bold" style={{ color: "#1C1917" }}>
            Review & Confirm
          </h4>
          <p className="text-xs mt-0.5" style={{ color: "#57534E" }}>
            {isVoid
              ? "This quotation has been cancelled. Please contact the agency for a new quotation."
              : "Review the details above. When you're ready, confirm to proceed with the booking."}
          </p>
        </div>
      </div>

      {isVoid ? (
        <div
          className="p-3 rounded-ui"
          style={{
            background: "rgba(185, 28, 28, 0.05)",
            border: "1px solid rgba(185, 28, 28, 0.20)",
          }}
        >
          <p className="text-xs font-medium" style={{ color: "#B91C1C" }}>
            This quotation has been voided. No further actions can be taken.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          <button
            type="button"
            onClick={onAccept}
            disabled={isAccepting || isCancelling}
            className="w-full flex items-center justify-center gap-2 px-6 py-3.5 rounded-ui text-sm font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            style={{
              background: "linear-gradient(135deg, #10B981 0%, #047857 100%)",
              color: "#FFFFFF",
              boxShadow: "0 4px 12px rgba(4, 120, 87, 0.25)",
              cursor: isAccepting || isCancelling ? "not-allowed" : "pointer",
              opacity: isAccepting || isCancelling ? 0.5 : 1,
            }}
            onMouseEnter={(e) => {
              if (!isAccepting && !isCancelling) {
                e.currentTarget.style.transform = "translateY(-1px)";
                e.currentTarget.style.boxShadow = "0 6px 16px rgba(4, 120, 87, 0.35)";
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "translateY(0)";
              e.currentTarget.style.boxShadow = "0 4px 12px rgba(4, 120, 87, 0.25)";
            }}
          >
            {isAccepting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Confirming...
              </>
            ) : (
              <>
                <CheckCircle2 size={16} aria-hidden="true" /> Accept & Confirm Booking
              </>
            )}
          </button>

          <div className={`grid gap-2 ${canReschedule ? "grid-cols-2" : "grid-cols-1"}`}>
            {canReschedule && (
              <button
                type="button"
                onClick={onOpenReschedule}
                disabled={isAccepting || isCancelling}
                className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-ui text-xs font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                style={{
                  background: "#FFFFFF",
                  border: "1px solid rgba(28, 25, 23, 0.10)",
                  color: "#44403C",
                  cursor: isAccepting || isCancelling ? "not-allowed" : "pointer",
                  opacity: isAccepting || isCancelling ? 0.5 : 1,
                }}
                onMouseEnter={(e) => {
                  if (!isAccepting && !isCancelling) {
                    e.currentTarget.style.background = "#F5F3F0";
                  }
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "#FFFFFF";
                }}
              >
                <RotateCw size={14} aria-hidden="true" /> Reschedule
              </button>
            )}
            <button
              type="button"
              onClick={onCancel}
              disabled={isAccepting || isCancelling}
              className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-ui text-xs font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              style={{
                background: "#FFFFFF",
                border: "1px solid rgba(185, 28, 28, 0.20)",
                color: "#B91C1C",
                cursor: isAccepting || isCancelling ? "not-allowed" : "pointer",
                opacity: isAccepting || isCancelling ? 0.5 : 1,
              }}
              onMouseEnter={(e) => {
                if (!isAccepting && !isCancelling) {
                  e.currentTarget.style.background = "rgba(185, 28, 28, 0.05)";
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "#FFFFFF";
              }}
            >
              {isCancelling ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Cancelling...
                </>
              ) : (
                <>
                  <XCircle size={14} aria-hidden="true" /> Cancel Booking
                </>
              )}
            </button>
          </div>

          <p className="text-2xs text-center mt-2" style={{ color: "#57534E" }}>
            Accepting confirms the booking and converts this quotation to an invoice.
          </p>
        </div>
      )}
    </div>
  );
}
