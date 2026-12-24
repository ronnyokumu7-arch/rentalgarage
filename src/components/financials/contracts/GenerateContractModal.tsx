// src/components/financials/contracts/GenerateContractModal.tsx
"use client";

import { APP_MESSAGES } from "@/lib/app-messages";
import { useState, useEffect } from "react";
import {
  CircleNotch as Loader2,
  FileText,
  WarningCircle as AlertCircle,
  CheckCircle as CheckCircle2,
  ArrowCounterClockwise as RotateCcw,
  LinkSimple as Link2,
  CalendarDots as CalendarDays,
  Signature as FileSignature,
  User,
  Car,
} from "@phosphor-icons/react/ssr";
import Modal from "@/components/ui/Modal";
import PremiumEntitySelector from "@/components/financials/shared/PremiumEntitySelector";
import { bookingsApi } from "@/lib/api/bookings";
import { contractsApi } from "@/lib/api/contracts";
import { getApiErrorMessage } from "@/lib/api-error";
import { getContractShareUrl } from "@/lib/public-links";
import type { Booking, Contract } from "@/lib/types";
import toast from "@/lib/notifications";
import StatusBadge from "@/components/ui/StatusBadge";
import { BOOKING_STATUS, CONTRACT_STATUS, statusOf } from "@/lib/status";
import { copyText } from "@/lib/utils/clipboard";

interface GenerateContractModalProps {
  open: boolean;
  onClose: () => void;
  onGenerated: () => void;
}

export default function GenerateContractModal({ open, onClose, onGenerated }: GenerateContractModalProps) {
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [loading, setLoading] = useState(false);

  // ✅ Fetch contracts when modal opens (for lookup)
  useEffect(() => {
    if (open) {
      contractsApi
        .list()
        .then(setContracts)
        .catch(() => toast.error(APP_MESSAGES.contractsLoadFailed));
    }
  }, [open]);

  // Unsigned contracts can be regenerated; signed contracts are immutable.
  const fetchEligibleBookings = async () => {
    const [bData, cData] = await Promise.all([bookingsApi.list(), contractsApi.list()]);

    const contractMap = new Map(cData.map((c: any) => [c.booking_id, c]));

    return bData.filter((b: any) => {
      const contract = contractMap.get(b.id);
      if (contract) {
        return !(
          contract.status === "signed" ||
          contract.signed_by_client ||
          contract.signed_at ||
          contract.client_signed_at ||
          contract.handover_signed_at
        );
      }
      return b.status === "pending" || b.status === "confirmed" || b.status === "active" || b.status === "completed";
    });
  };

  const existingContract = selectedBooking ? contracts.find((c: any) => c.booking_id === selectedBooking.id) : null;
  const isSignedContract = Boolean(
    existingContract &&
    (existingContract.status === "signed" ||
      existingContract.signed_by_client ||
      existingContract.signed_at ||
      existingContract.client_signed_at ||
      existingContract.handover_signed_at)
  );
  const isVoidContract = existingContract?.status === "void";

  const handleGenerateOrRegenerate = async () => {
    if (!selectedBooking) return;
    setLoading(true);
    let loadingToastId: string | undefined;

    try {
      if (existingContract) {
        loadingToastId = toast.loading("Regenerating contract...", { duration: 1000 });
        await contractsApi.regenerate(selectedBooking.id);
        toast.dismiss(loadingToastId);
        loadingToastId = undefined;
        toast.success(APP_MESSAGES.toastContractRegeneratedSuccessfully);

        window.dispatchEvent(new CustomEvent("contract:updated"));
        window.dispatchEvent(new CustomEvent("booking:updated"));
        onGenerated();
        handleClose();
      } else {
        // Generate new contract for orphan bookings
        loadingToastId = toast.loading("Generating contract...", { duration: 1000 });
        await contractsApi.generateForBooking(selectedBooking.id);
        toast.dismiss(loadingToastId);
        loadingToastId = undefined;

        // ✅ AUTO-REFRESH: notify contracts + bookings list to refetch
        window.dispatchEvent(new CustomEvent("contract:created"));
        window.dispatchEvent(new CustomEvent("booking:updated"));

        onGenerated();
        handleClose();
      }
    } catch (error: any) {
      if (loadingToastId) toast.dismiss(loadingToastId);
      toast.error(error.response?.data?.detail || APP_MESSAGES.toastFailedToProcessContract);
    } finally {
      setLoading(false);
    }
  };

  const handleCopyContractLink = async () => {
    if (!selectedBooking || !existingContract) return;
    setLoading(true);
    try {
      const res = await contractsApi.generateShareLink(existingContract.id, { skipToast: true });
      const fullUrl = getContractShareUrl(res.share_token, res.share_url);
      await copyText(fullUrl);
      toast.success(APP_MESSAGES.contractLinkCopied);
      window.dispatchEvent(new CustomEvent("contract:updated"));
      onGenerated();
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, APP_MESSAGES.toastFailedToGenerateContractLink));
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setSelectedBooking(null);
    onClose();
  };

  // ✅ Render premium booking card for the selector (Uses enriched fields)
  const renderBookingCard = (booking: any) => {
    const contract = contracts.find((c: any) => c.booking_id === booking.id);
    const status = contract
      ? {
          ...statusOf(CONTRACT_STATUS, contract.status),
          label: `Contract: ${statusOf(CONTRACT_STATUS, contract.status).label}`,
        }
      : {
          label: `Booking: ${statusOf(BOOKING_STATUS, booking.status).label}`,
          tone: "warning" as const,
          hint: "No contract yet",
        };
    const clientName = booking.client_name || booking.client?.full_name || "Unknown Client";
    const vehiclePlate = booking.vehicle_plate || booking.vehicle?.plate_number || "N/A";

    return (
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <div className="w-10 h-10 rounded-ui bg-gradient-to-br from-violet-500/20 to-violet-500/5 border border-violet-500/20 flex items-center justify-center flex-shrink-0">
          <FileSignature size={16} className="text-violet-600 dark:text-violet-400" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="text-sm font-bold text-[var(--color-ink)] truncate">
              {booking.booking_number || `Booking #${booking.id}`}
            </p>
            <StatusBadge {...status} size="sm" />
          </div>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="text-2xs text-[var(--color-ink-muted)] flex items-center gap-1">
              <User size={10} aria-hidden="true" />
              {clientName}
            </span>
            <span className="text-2xs text-[var(--color-ink-subtle)]">•</span>
            <span className="text-2xs font-mono text-[var(--color-ink-muted)] flex items-center gap-1">
              <Car size={10} aria-hidden="true" />
              {vehiclePlate}
            </span>
          </div>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="text-2xs text-[var(--color-ink-muted)] flex items-center gap-1">
              <CalendarDays size={10} aria-hidden="true" />
              {new Date(booking.start_date).toLocaleDateString("en-US", { month: "short", day: "numeric" })} →{" "}
              {new Date(booking.end_date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
            </span>
            <span className="text-2xs text-[var(--color-ink-subtle)]">•</span>
            <span className="text-2xs font-bold text-[var(--color-primary)]">
              {booking.currency_code} {Number(booking.total_amount).toLocaleString()}
            </span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Contract Management"
      subtitle="Generate or refresh a contract from the latest booking details"
      size="wide"
    >
      <div className="space-y-6">
        {/* ✅ Premium Entity Selector for Bookings */}
        <PremiumEntitySelector
          fetcher={fetchEligibleBookings}
          searchKeys={["booking_number", "client_name", "id"]}
          placeholder="Select a booking..."
          emptyMessage="No eligible bookings. Signed contracts cannot be regenerated."
          renderEntityCard={renderBookingCard}
          selectedId={selectedBooking?.id || null}
          onSelect={() => {
            setSelectedBooking((prev) => prev);
          }}
          onSelectEntity={(booking) => {
            setSelectedBooking(booking as Booking);
          }}
          label="Select Booking"
          required
        />

        {selectedBooking && (
          <div className="p-5 rounded-ui bg-[var(--color-surface-hover)] border border-[var(--color-surface-border)]">
            <div className="flex items-center gap-2 mb-4">
              <FileText size={16} className="text-[var(--color-primary)]" aria-hidden="true" />
              <span className="text-2xs font-bold text-[var(--color-ink-muted)] uppercase tracking-wider">
                Booking Details
              </span>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-2xs font-bold text-[var(--color-ink-muted)] uppercase tracking-wider mb-1">
                  Booking ID
                </p>
                <p className="text-sm font-bold text-[var(--color-ink)]">
                  {selectedBooking.booking_number || `#${selectedBooking.id}`}
                </p>
              </div>
              <div>
                <p className="text-2xs font-bold text-[var(--color-ink-muted)] uppercase tracking-wider mb-1">Status</p>
                <p className="text-sm font-bold text-[var(--color-ink)] capitalize">{selectedBooking.status}</p>
              </div>
              <div>
                <p className="text-2xs font-bold text-[var(--color-ink-muted)] uppercase tracking-wider mb-1">
                  Start Date
                </p>
                <p className="text-sm font-bold text-[var(--color-ink)]">
                  {new Date(selectedBooking.start_date).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </p>
              </div>
              <div>
                <p className="text-2xs font-bold text-[var(--color-ink-muted)] uppercase tracking-wider mb-1">
                  End Date
                </p>
                <p className="text-sm font-bold text-[var(--color-ink)]">
                  {new Date(selectedBooking.end_date).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </p>
              </div>
            </div>

            {existingContract && (
              <div
                className={`mt-4 p-4 rounded-ui border ${
                  isVoidContract
                    ? "bg-[var(--color-danger-bg)]/30 border-[var(--color-danger-bg)]"
                    : "bg-[var(--color-success-bg)]/30 border-[var(--color-success-bg)]"
                }`}
              >
                <div className="flex items-center gap-2">
                  {isVoidContract ? (
                    <AlertCircle size={16} className="text-[var(--color-danger-text)]" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 size={16} className="text-[var(--color-success-text)]" aria-hidden="true" />
                  )}
                  <span
                    className={`text-xs font-bold ${
                      isVoidContract ? "text-[var(--color-danger-text)]" : "text-[var(--color-success-text)]"
                    }`}
                  >
                    Contract exists ({existingContract.status})
                  </span>
                </div>
                <p className="text-xs text-[var(--color-ink-muted)] mt-1">
                  {isSignedContract
                    ? "Signed contracts are locked."
                    : "Clicking the button will regenerate the contract from the latest booking details."}
                </p>
              </div>
            )}
          </div>
        )}

        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-3 pt-4 border-t border-[var(--color-surface-border)]">
          <button
            type="button"
            onClick={handleClose}
            className="w-full sm:w-auto px-5 py-2.5 rounded-ui text-sm font-semibold text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-ink)] transition-all"
          >
            Cancel
          </button>
          {existingContract && !isSignedContract && (
            <button
              type="button"
              onClick={handleCopyContractLink}
              disabled={loading}
              className="flex w-full sm:w-auto items-center justify-center gap-2 px-5 py-2.5 rounded-ui text-sm font-semibold text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-ink)] transition-all disabled:opacity-50"
            >
              <Link2 size={14} aria-hidden="true" />
              Copy Contract Link
            </button>
          )}
          <button
            onClick={handleGenerateOrRegenerate}
            disabled={loading || !selectedBooking}
            className="flex w-full sm:w-auto items-center justify-center gap-2 px-6 py-2.5 rounded-ui text-sm font-bold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] shadow-[var(--shadow-md)] hover:shadow-[var(--shadow-lg)] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <Loader2 size={14} className="animate-spin" aria-hidden="true" />
            ) : isVoidContract ? (
              <RotateCcw size={14} aria-hidden="true" />
            ) : (
              <FileText size={14} aria-hidden="true" />
            )}
            {loading ? "Processing..." : existingContract ? "Regenerate Contract" : "Generate Contract"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
