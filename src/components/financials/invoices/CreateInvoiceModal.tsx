// src/components/financials/invoices/CreateInvoiceModal.tsx
"use client";

import { useState, useEffect, useMemo } from "react";
import { CircleNotch as Loader2, FileText, CalendarDots as CalendarDays, User, Car } from "@phosphor-icons/react/ssr";
import Modal from "@/components/ui/Modal";
import PremiumEntitySelector from "@/components/financials/shared/PremiumEntitySelector";
import { bookingsApi, type GenerateInvoicePayload } from "@/lib/api/bookings";
import { invoicesApi } from "@/lib/api/invoices";
import type { Booking, Invoice } from "@/lib/types";
import toast from "react-hot-toast";
import StatusBadge from "@/components/ui/StatusBadge";
import { INVOICE_STATUS, statusOf } from "@/lib/status";
import { listPrice } from "@/lib/booking-detail/money";
import { invoicePrice, percentText, totalForRate } from "@/lib/invoice-price";
import { amountInput, isWholeAmount, NO_CENTS } from "@/lib/whole-money";

interface CreateInvoiceModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}

// ── Design System Constants ──────────────────────────────────────────────────
const inputClass =
  "w-full px-4 py-3 rounded-ui border border-[var(--color-surface-border)] bg-[var(--color-surface)] text-[var(--color-ink)] placeholder-[var(--color-ink-subtle)] focus:ring-2 focus:ring-[var(--color-primary)]/20 focus:border-[var(--color-primary)] outline-none transition-all duration-200 text-sm";
const labelClass = "block text-2xs font-bold uppercase tracking-wider text-[var(--color-ink-muted)] mb-2";

export default function CreateInvoiceModal({ open, onClose, onCreated }: CreateInvoiceModalProps) {
  const [selectedBookingId, setSelectedBookingId] = useState<number | null>(null);
  const [selectedBookingObj, setSelectedBookingObj] = useState<Booking | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);

  const [priceEditMode, setPriceEditMode] = useState<"daily_rate" | "total">("total");
  const [adjustedDailyRate, setAdjustedDailyRate] = useState("");
  const [adjustedTotal, setAdjustedTotal] = useState("");
  const [discountReason, setDiscountReason] = useState("");
  const [dueDate, setDueDate] = useState<string>("");
  const [notes, setNotes] = useState<string>("");

  const [loading, setLoading] = useState(false);

  // ✅ Fetch invoices when modal opens (for existing invoice lookup)
  useEffect(() => {
    if (open) {
      invoicesApi
        .list()
        .then(setInvoices)
        .catch(() => toast.error("Failed to load invoices"));
    }
  }, [open]);

  // ✅ Use the reusable hook to fetch eligible bookings
  const fetchEligibleBookings = async () => {
    const [bData, iData] = await Promise.all([bookingsApi.list(), invoicesApi.list()]);

    const invoiceMap = new Map<number, Invoice>();
    iData.forEach((invoice) => {
      if (invoice.booking_id === null || invoice.doc_type !== "invoice") return;
      const current = invoiceMap.get(invoice.booking_id);
      const isOpen = invoice.status !== "paid" && invoice.status !== "void";
      const currentIsOpen = current && current.status !== "paid" && current.status !== "void";
      if (!current || (isOpen && !currentIsOpen)) {
        invoiceMap.set(invoice.booking_id, invoice);
      }
    });

    // Filter to only eligible bookings
    return bData.filter((b) => {
      const isBookingActive = ["pending", "confirmed", "active"].includes(b.status);
      if (!isBookingActive) return false;

      const invoice = invoiceMap.get(b.id);
      if (!invoice) return true;

      return invoice.status !== "paid" && invoice.status !== "void";
    });
  };

  const existingInvoice = invoices.find(
    (inv) =>
      inv.booking_id === selectedBookingId &&
      inv.doc_type === "invoice" &&
      inv.status !== "paid" &&
      inv.status !== "void"
  );
  const isExtensionInvoice = existingInvoice?.invoice_kind === "extension";

  // ✅ ENGINE RULE (matches backend): ceil(duration / 24h), min 1 day.
  const billableDays = useMemo(() => {
    if (!selectedBookingObj) return 1;
    const startStr = selectedBookingObj.pickup_at || selectedBookingObj.start_date;
    const endStr = selectedBookingObj.scheduled_return_at || selectedBookingObj.end_date;
    if (!startStr || !endStr) return 1;
    const start = new Date(startStr);
    const end = new Date(endStr);
    const hours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
    if (!isFinite(hours) || hours <= 0) return 1;
    return Math.max(1, Math.ceil(hours / 24));
  }, [selectedBookingObj]);

  const effectiveDailyRate = useMemo(() => {
    if (!selectedBookingObj) return 0;
    return Number(selectedBookingObj.daily_rate) || 0;
  }, [selectedBookingObj]);
  const canEditDailyRate =
    !isExtensionInvoice && selectedBookingObj?.service_type === "selfdrive" && effectiveDailyRate > 0;

  const grossAmount =
    isExtensionInvoice && existingInvoice
      ? Number(existingInvoice.amount_due) + Number(existingInvoice.discount_amount || 0)
      : selectedBookingObj
        ? Number(selectedBookingObj.total_amount) || 0
        : 0;
  const additionalFees = selectedBookingObj
    ? [
        { label: "Delivery fee", amount: Number(selectedBookingObj.delivery_fee) || 0 },
        { label: "Toll fees", amount: Number(selectedBookingObj.toll_fees) || 0 },
        { label: "Parking fees", amount: Number(selectedBookingObj.parking_fees) || 0 },
      ].filter((fee) => fee.amount > 0)
    : [];
  const additionalFeesTotal = additionalFees.reduce((total, fee) => total + fee.amount, 0);
  const rentalOrServiceSubtotal =
    selectedBookingObj?.service_type === "selfdrive"
      ? effectiveDailyRate * billableDays
      : grossAmount - additionalFeesTotal;
  const otherCharges = grossAmount - rentalOrServiceSubtotal - additionalFeesTotal;
  // The total is the price, exactly as typed. The daily rate box only helps to
  // work a total out; the rate on file never changes (lib/invoice-price.ts).
  const rateIsWhole = priceEditMode !== "daily_rate" || !adjustedDailyRate.trim() || isWholeAmount(adjustedDailyRate);
  const hasValidTargetTotal = isWholeAmount(adjustedTotal) && rateIsWhole;
  const price = invoicePrice(grossAmount, hasValidTargetTotal ? Number(adjustedTotal) : grossAmount);
  const amountPaid = Number(existingInvoice?.amount_paid) || 0;
  const balanceDue = Math.max(0, price.total - amountPaid);
  const discountBelowPaidAmount = Boolean(existingInvoice) && amountPaid > price.total;
  const formatMoney = (amount: number) =>
    `${selectedBookingObj?.currency_code || "KES"} ${amount.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

  const handleDailyRateChange = (value: string) => {
    setAdjustedDailyRate(value);
    if (!isWholeAmount(value)) return;
    setAdjustedTotal(amountInput(totalForRate(grossAmount, effectiveDailyRate, billableDays, Number(value))));
  };

  const handlePriceEditModeChange = (mode: "daily_rate" | "total") => {
    if (mode === priceEditMode) return;
    // The total stays as it is. Going to the rate box starts empty (its hint is the
    // rate on file); coming back shows the rate on file again.
    setAdjustedDailyRate(mode === "daily_rate" ? "" : amountInput(effectiveDailyRate));
    setPriceEditMode(mode);
  };

  // ✅ Pre-fill form when booking changes
  useEffect(() => {
    if (selectedBookingObj) {
      const currentTotal = existingInvoice
        ? Number(existingInvoice.amount_due)
        : Number(selectedBookingObj.total_amount);
      setPriceEditMode(canEditDailyRate && !existingInvoice ? "daily_rate" : "total");
      setAdjustedDailyRate(effectiveDailyRate > 0 ? amountInput(effectiveDailyRate) : "");
      setAdjustedTotal(amountInput(currentTotal));
      setDiscountReason(existingInvoice?.discount_reason || "");
      setDueDate((existingInvoice?.due_date || selectedBookingObj.end_date).split("T")[0]);
      setNotes(existingInvoice?.notes || `Auto-generated for Booking #${selectedBookingObj.booking_number}`);
    } else {
      setPriceEditMode("total");
      setAdjustedDailyRate("");
      setAdjustedTotal("");
      setDiscountReason("");
      setDueDate("");
      setNotes("");
    }
  }, [selectedBookingObj, existingInvoice, canEditDailyRate, effectiveDailyRate]);

  const handleSubmit = async () => {
    if (discountBelowPaidAmount) {
      toast.error("The invoice total cannot be lower than the amount already paid.");
      return;
    }

    if (!selectedBookingId || !dueDate || !hasValidTargetTotal) {
      toast.error(`Enter the invoice total. ${NO_CENTS}`);
      return;
    }

    setLoading(true);
    try {
      const payload: GenerateInvoicePayload = {
        adjusted_total: price.total,
        discount_reason: price.discount > 0 ? discountReason.trim() || undefined : "",
        due_date: new Date(dueDate).toISOString(),
        notes: notes,
      };

      await bookingsApi.generateInvoice(selectedBookingId, payload);
      toast.success(existingInvoice ? "Invoice updated successfully!" : "Invoice generated successfully!");

      // ✅ AUTO-REFRESH: notify invoices list to refetch (new/updated invoice appears instantly)
      window.dispatchEvent(new CustomEvent("invoice:updated"));

      onCreated();
      handleClose();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { detail?: string } } };
      toast.error(err.response?.data?.detail || "Failed to process invoice");
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setSelectedBookingId(null);
    setSelectedBookingObj(null);
    onClose();
  };

  // ✅ Render premium booking card for the selector (Uses enriched fields)
  const renderBookingCard = (booking: Booking) => {
    const invoice = invoices.find((inv) => inv.booking_id === booking.id);
    const status = invoice
      ? {
          ...statusOf(INVOICE_STATUS, invoice.status),
          label: `Invoice: ${statusOf(INVOICE_STATUS, invoice.status).label}`,
        }
      : { label: "No invoice yet", tone: "neutral" as const };
    const clientName = booking.client_name || booking.client?.full_name || "Unknown Client";
    const vehiclePlate = booking.vehicle_plate || booking.vehicle?.plate_number || "N/A";

    return (
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <div className="w-10 h-10 rounded-ui bg-gradient-to-br from-[var(--color-primary)]/20 to-[var(--color-primary)]/5 border border-[var(--color-primary)]/20 flex items-center justify-center flex-shrink-0">
          <FileText size={16} className="text-[var(--color-primary)]" aria-hidden="true" />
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
              {booking.currency_code} {listPrice(booking).toLocaleString()}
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
      title="Generate Invoice"
      subtitle="Set the price the client pays. A lower total is a discount; the daily rate on file never changes."
      size="wide"
    >
      <div className="space-y-6">
        {/* ✅ Premium Entity Selector */}
        <PremiumEntitySelector
          fetcher={fetchEligibleBookings}
          // ✅ FIXED: Removed nested keys (client.full_name, vehicle.plate_number)
          searchKeys={["booking_number", "client_name", "id"]}
          placeholder="Select a booking..."
          emptyMessage="No eligible bookings. Ensure bookings are Pending/Active and invoices are not Paid."
          renderEntityCard={renderBookingCard}
          selectedId={selectedBookingId}
          onSelect={(id) => {
            setSelectedBookingId(id);
            setSelectedBookingObj((prev) => prev);
          }}
          onSelectEntity={(booking) => {
            setSelectedBookingObj(booking as Booking);
          }}
          label="Select Booking"
          required
        />

        {/* Booking & Invoice Preview */}
        {selectedBookingObj && (
          <div className="p-5 rounded-ui bg-[var(--color-surface-hover)] border border-[var(--color-surface-border)] space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-2xs font-bold text-[var(--color-ink-muted)] uppercase tracking-wider">
                Booking Details
              </span>
              <div className="flex items-center gap-2">
                <StatusBadge label={`${billableDays} day${billableDays > 1 ? "s" : ""}`} dot={false} />
                {existingInvoice && <StatusBadge {...statusOf(INVOICE_STATUS, existingInvoice.status)} />}
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <p className="text-2xs font-bold text-[var(--color-ink-muted)] uppercase tracking-wider mb-1">Start</p>
                <p className="text-sm font-bold text-[var(--color-ink)]">
                  {new Date(selectedBookingObj.start_date).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })}
                </p>
              </div>
              <div>
                <p className="text-2xs font-bold text-[var(--color-ink-muted)] uppercase tracking-wider mb-1">End</p>
                <p className="text-sm font-bold text-[var(--color-ink)]">
                  {new Date(selectedBookingObj.end_date).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })}
                </p>
              </div>
              <div>
                <p className="text-2xs font-bold text-[var(--color-ink-muted)] uppercase tracking-wider mb-1">
                  Current Total
                </p>
                <p className="text-sm font-bold text-[var(--color-ink)]">
                  {selectedBookingObj.currency_code} {listPrice(selectedBookingObj).toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Customization Form */}
        {selectedBookingObj && (
          <div className="space-y-4">
            <div className="p-4 rounded-ui bg-[var(--color-surface-hover)] border border-[var(--color-surface-border)] space-y-2">
              <p className={labelClass}>Price breakdown</p>
              {isExtensionInvoice ? (
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="text-[var(--color-ink-muted)]">Additional extension charge</span>
                  <span className="font-semibold text-[var(--color-ink)]">{formatMoney(grossAmount)}</span>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="text-[var(--color-ink-muted)]">
                      {selectedBookingObj.service_type === "selfdrive"
                        ? `Original vehicle rental · ${formatMoney(effectiveDailyRate)} × ${billableDays} day${billableDays === 1 ? "" : "s"}`
                        : "Base service charge"}
                    </span>
                    <span className="font-semibold text-[var(--color-ink)]">
                      {formatMoney(rentalOrServiceSubtotal)}
                    </span>
                  </div>
                  {additionalFees.map((fee) => (
                    <div key={fee.label} className="flex items-center justify-between gap-3 text-xs">
                      <span className="text-[var(--color-ink-muted)]">{fee.label}</span>
                      <span className="font-semibold text-[var(--color-ink)]">{formatMoney(fee.amount)}</span>
                    </div>
                  ))}
                  {Math.abs(otherCharges) >= 0.005 && (
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <span className="text-[var(--color-ink-muted)]">
                        {otherCharges < 0 ? "Booking adjustment" : "Other booking charges"}
                      </span>
                      <span className="font-semibold text-[var(--color-ink)]">
                        {otherCharges < 0 ? "− " : ""}
                        {formatMoney(Math.abs(otherCharges))}
                      </span>
                    </div>
                  )}
                </>
              )}
              <div className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--color-surface-border)] text-xs">
                <span className="font-bold text-[var(--color-ink)]">
                  {isExtensionInvoice ? "Extension charge before adjustment" : "Original total"}
                </span>
                <span className="font-bold text-[var(--color-ink)]">{formatMoney(grossAmount)}</span>
              </div>
              {price.discount > 0 && (
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="text-[var(--color-success-text)]">
                    Discount ({percentText(price.discountPercent)}%)
                  </span>
                  <span className="font-semibold text-[var(--color-success-text)]">
                    − {formatMoney(price.discount)}
                  </span>
                </div>
              )}
              {price.adjustment > 0 && (
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="text-[var(--color-ink-muted)]">Price adjustment</span>
                  <span className="font-semibold text-[var(--color-ink)]">+ {formatMoney(price.adjustment)}</span>
                </div>
              )}
              <div className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--color-surface-border)]">
                <span className="text-sm font-bold text-[var(--color-ink)]">Invoice total</span>
                <span className="text-sm font-bold text-[var(--color-ink)]">{formatMoney(price.total)}</span>
              </div>
              {existingInvoice && amountPaid > 0 && (
                <>
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="text-[var(--color-ink-muted)]">Amount paid</span>
                    <span className="font-semibold text-[var(--color-ink)]">{formatMoney(amountPaid)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="font-bold text-[var(--color-ink)]">Balance due</span>
                    <span className="font-bold text-[var(--color-ink)]">{formatMoney(balanceDue)}</span>
                  </div>
                  {discountBelowPaidAmount && (
                    <p className="text-xs font-medium text-[var(--color-danger-text)]">
                      The adjusted invoice total can&apos;t be lower than the amount already paid.
                    </p>
                  )}
                </>
              )}
            </div>

            {canEditDailyRate && (
              <div>
                <label className={labelClass}>Price edit mode</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handlePriceEditModeChange("daily_rate")}
                    className={`rounded-ui border-2 p-2.5 text-left text-xs font-semibold transition-all ${
                      priceEditMode === "daily_rate"
                        ? "border-[var(--color-primary)] bg-[var(--color-primary)]/5 text-[var(--color-primary)]"
                        : "border-[var(--color-surface-border)] bg-[var(--color-surface)] text-[var(--color-ink-muted)]"
                    }`}
                  >
                    Edit daily rate
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePriceEditModeChange("total")}
                    className={`rounded-ui border-2 p-2.5 text-left text-xs font-semibold transition-all ${
                      priceEditMode === "total"
                        ? "border-[var(--color-primary)] bg-[var(--color-primary)]/5 text-[var(--color-primary)]"
                        : "border-[var(--color-surface-border)] bg-[var(--color-surface)] text-[var(--color-ink-muted)]"
                    }`}
                  >
                    Edit invoice total
                  </button>
                </div>
                <p className="mt-1.5 text-2xs text-[var(--color-ink-muted)]">
                  A new daily rate only works out the total: fees stay as they are, and the rate on file is kept.
                </p>
              </div>
            )}

            <div className={`grid gap-3 ${canEditDailyRate ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"}`}>
              {canEditDailyRate && (
                <div>
                  <label className={labelClass}>Daily rate ({selectedBookingObj.currency_code})</label>
                  <input
                    type="number"
                    step={1}
                    inputMode="numeric"
                    min="0"
                    value={adjustedDailyRate}
                    onChange={(e) => handleDailyRateChange(e.target.value)}
                    disabled={priceEditMode !== "daily_rate"}
                    className={`${inputClass} disabled:opacity-60 disabled:cursor-not-allowed`}
                    placeholder={`${amountInput(effectiveDailyRate)} on file`}
                    aria-invalid={!rateIsWhole}
                  />
                </div>
              )}
              <div>
                <label className={labelClass}>Adjusted invoice total ({selectedBookingObj.currency_code})</label>
                <input
                  type="number"
                  step={1}
                  inputMode="numeric"
                  min="0"
                  value={adjustedTotal}
                  onChange={(e) => setAdjustedTotal(e.target.value)}
                  disabled={canEditDailyRate && priceEditMode !== "total"}
                  className={`${inputClass} disabled:opacity-60 disabled:cursor-not-allowed`}
                  placeholder="0"
                  aria-invalid={!isWholeAmount(adjustedTotal)}
                />
              </div>
            </div>
            {!hasValidTargetTotal && (
              <p className="-mt-2 text-2xs text-[var(--color-danger-text)]">Enter the price. {NO_CENTS}</p>
            )}
            {price.discount > 0 && (
              <div>
                <label className={labelClass}>Discount reason</label>
                <input
                  type="text"
                  value={discountReason}
                  onChange={(e) => setDiscountReason(e.target.value)}
                  maxLength={500}
                  className={inputClass}
                  placeholder="Optional reason for this discount"
                />
              </div>
            )}

            <div>
              <label className={labelClass}>
                Due Date <span className="text-[var(--color-danger)]">*</span>
              </label>
              <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={inputClass} />
            </div>

            <div>
              <label className={labelClass}>Notes / Add-ons</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                className={`${inputClass} resize-none`}
                placeholder="e.g., +KES 500 for airport pickup, 10% loyalty discount applied..."
              />
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-3 pt-4 border-t border-[var(--color-surface-border)]">
          <button
            type="button"
            onClick={handleClose}
            className="w-full sm:w-auto px-5 py-2.5 rounded-ui text-sm font-semibold text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-ink)] transition-all"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading || !selectedBookingId || !dueDate || !hasValidTargetTotal || discountBelowPaidAmount}
            className="flex w-full sm:w-auto items-center justify-center gap-2 px-6 py-2.5 rounded-ui text-sm font-bold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] shadow-[var(--shadow-md)] hover:shadow-[var(--shadow-lg)] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <Loader2 size={14} className="animate-spin" aria-hidden="true" />
            ) : (
              <FileText size={14} aria-hidden="true" />
            )}
            {loading ? "Processing..." : existingInvoice ? "Update Invoice" : "Generate Invoice"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
