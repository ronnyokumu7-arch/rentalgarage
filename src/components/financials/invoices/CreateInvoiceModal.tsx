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

interface CreateInvoiceModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}

// ── Design System Constants ──────────────────────────────────────────────────
const inputClass = "w-full px-4 py-3 rounded-xl border border-[var(--color-surface-border)] bg-[var(--color-surface)] text-[var(--color-ink)] placeholder-[var(--color-ink-subtle)] focus:ring-2 focus:ring-[var(--color-primary)]/20 focus:border-[var(--color-primary)] outline-none transition-all duration-200 text-sm";
const labelClass = "block text-[10px] font-bold uppercase tracking-wider text-[var(--color-ink-muted)] mb-2";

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
      invoicesApi.list().then(setInvoices).catch(() => toast.error("Failed to load invoices"));
    }
  }, [open]);

  // ✅ Use the reusable hook to fetch eligible bookings
  const fetchEligibleBookings = async () => {
    const [bData, iData] = await Promise.all([
      bookingsApi.list(),
      invoicesApi.list()
    ]);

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
      const isBookingActive = ['pending', 'confirmed', 'active'].includes(b.status);
      if (!isBookingActive) return false;

      const invoice = invoiceMap.get(b.id);
      if (!invoice) return true;

      return invoice.status !== 'paid' && invoice.status !== 'void';
    });
  };

  const existingInvoice = invoices.find(
    (inv) =>
      inv.booking_id === selectedBookingId &&
      inv.doc_type === "invoice" &&
      inv.status !== "paid" &&
      inv.status !== "void",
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
    !isExtensionInvoice &&
    selectedBookingObj?.service_type === "selfdrive" &&
    effectiveDailyRate > 0;

  const grossAmount = isExtensionInvoice && existingInvoice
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
  const rentalOrServiceSubtotal = selectedBookingObj?.service_type === "selfdrive"
    ? effectiveDailyRate * billableDays
    : grossAmount - additionalFeesTotal;
  const otherCharges = grossAmount - rentalOrServiceSubtotal - additionalFeesTotal;
  const dailyRateInput = adjustedDailyRate.trim() ? Number(adjustedDailyRate) : NaN;
  const totalInput = adjustedTotal.trim() ? Number(adjustedTotal) : NaN;
  const activePriceInput = priceEditMode === "daily_rate" ? adjustedDailyRate : adjustedTotal;
  const parsedActivePrice = priceEditMode === "daily_rate" ? dailyRateInput : totalInput;
  const validAdjustedPrice =
    activePriceInput.trim() !== "" &&
    Number.isFinite(parsedActivePrice) &&
    parsedActivePrice >= 0 &&
    !/\.\d{3,}$/.test(activePriceInput.trim());
  const unroundedTargetTotal = priceEditMode === "daily_rate"
    ? dailyRateInput * billableDays + (grossAmount - effectiveDailyRate * billableDays)
    : totalInput;
  const hasValidTargetTotal =
    validAdjustedPrice && Number.isFinite(unroundedTargetTotal) && unroundedTargetTotal >= 0;
  const roundMoney = (amount: number) =>
    Math.round((amount + Number.EPSILON) * 100) / 100;
  const amountDue = hasValidTargetTotal ? roundMoney(unroundedTargetTotal) : 0;
  const discountAmount = hasValidTargetTotal
    ? roundMoney(Math.max(0, grossAmount - amountDue))
    : 0;
  const discountPercent = grossAmount > 0
    ? Number((discountAmount / grossAmount * 100).toFixed(6))
    : 0;
  const priceIncrease = hasValidTargetTotal
    ? roundMoney(Math.max(0, amountDue - grossAmount))
    : 0;
  const amountPaid = Number(existingInvoice?.amount_paid) || 0;
  const balanceDue = Math.max(0, amountDue - amountPaid);
  const discountBelowPaidAmount = Boolean(existingInvoice) && amountPaid > amountDue;
  const discountPercentDisplay = discountPercent.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 6,
  });
  const formatMoney = (amount: number) =>
    `${selectedBookingObj?.currency_code || "KES"} ${amount.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const handleDailyRateChange = (value: string) => {
    setAdjustedDailyRate(value);
    const rate = value.trim() ? Number(value) : NaN;
    if (!Number.isFinite(rate) || rate < 0 || !billableDays) {
      setAdjustedTotal("");
      return;
    }

    const total = rate * billableDays + (grossAmount - effectiveDailyRate * billableDays);
    setAdjustedTotal(total >= 0 ? roundMoney(total).toFixed(2) : "");
  };

  const handleTotalChange = (value: string) => {
    setAdjustedTotal(value);
    const total = value.trim() ? Number(value) : NaN;
    if (!Number.isFinite(total) || total < 0 || !billableDays) {
      setAdjustedDailyRate("");
      return;
    }

    const rate = (total - (grossAmount - effectiveDailyRate * billableDays)) / billableDays;
    setAdjustedDailyRate(rate >= 0 ? rate.toFixed(2) : "");
  };

  const handlePriceEditModeChange = (mode: "daily_rate" | "total") => {
    if (mode === priceEditMode) return;

    if (mode === "daily_rate" && Number.isFinite(totalInput)) {
      const rate = (totalInput - (grossAmount - effectiveDailyRate * billableDays)) / billableDays;
      setAdjustedDailyRate(rate >= 0 ? rate.toFixed(2) : "");
    } else if (mode === "total" && Number.isFinite(dailyRateInput)) {
      const total = dailyRateInput * billableDays +
        (grossAmount - effectiveDailyRate * billableDays);
      setAdjustedTotal(total >= 0 ? roundMoney(total).toFixed(2) : "");
    }

    setPriceEditMode(mode);
  };

  // ✅ Pre-fill form when booking changes
  useEffect(() => {
    if (selectedBookingObj) {
      const currentTotal = existingInvoice
        ? Number(existingInvoice.amount_due)
        : Number(selectedBookingObj.total_amount);
      setPriceEditMode(canEditDailyRate && !existingInvoice ? "daily_rate" : "total");
      setAdjustedDailyRate(effectiveDailyRate > 0 ? effectiveDailyRate.toFixed(2) : "");
      setAdjustedTotal(Number.isFinite(currentTotal) ? currentTotal.toFixed(2) : "");
      setDiscountReason(existingInvoice?.discount_reason || "");
      setDueDate((existingInvoice?.due_date || selectedBookingObj.end_date).split('T')[0]);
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
      toast.error("Enter a valid daily rate or invoice total");
      return;
    }

    setLoading(true);
    try {
      const payload: GenerateInvoicePayload = {
        adjusted_total: amountDue,
        discount_reason: discountAmount > 0 ? discountReason.trim() || undefined : "",
        due_date: new Date(dueDate).toISOString(),
        notes: notes,
      };

      await bookingsApi.generateInvoice(selectedBookingId, payload);
      toast.success(
        existingInvoice
          ? "Invoice updated successfully!"
          : "Invoice generated successfully!"
      );
      
      // ✅ AUTO-REFRESH: notify invoices list to refetch (new/updated invoice appears instantly)
      window.dispatchEvent(new CustomEvent('invoice:updated'));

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

  const getStatusStyle = (status: string) => {
    switch (status) {
      case "paid": return "bg-[var(--color-success-bg)] text-[var(--color-success-text)]";
      case "overdue": return "bg-[var(--color-danger-bg)] text-[var(--color-danger-text)]";
      case "void": return "bg-[var(--color-surface-hover)] text-[var(--color-ink-muted)]";
      case "sent": return "bg-[var(--color-primary-muted)] text-[var(--color-primary-text)]";
      default: return "bg-[var(--color-warning-bg)] text-[var(--color-warning-text)]";
    }
  };

  // ✅ Render premium booking card for the selector (Uses enriched fields)
  const renderBookingCard = (booking: Booking) => {
    const invoice = invoices.find((inv) => inv.booking_id === booking.id);
    const statusLabel = invoice ? `Invoice: ${invoice.status}` : "No Invoice Yet";
    const statusStyle = invoice ? getStatusStyle(invoice.status) : "bg-[var(--color-surface-hover)] text-[var(--color-ink-muted)]";
    const clientName = booking.client_name || booking.client?.full_name || "Unknown Client";
    const vehiclePlate = booking.vehicle_plate || booking.vehicle?.plate_number || "N/A";

    return (
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[var(--color-primary)]/20 to-[var(--color-primary)]/5 border border-[var(--color-primary)]/20 flex items-center justify-center flex-shrink-0">
          <FileText size={16} className="text-[var(--color-primary)]" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="text-sm font-bold text-[var(--color-ink)] truncate">
              {booking.booking_number || `Booking #${booking.id}`}
            </p>
            <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${statusStyle}`}>
              {statusLabel}
            </span>
          </div>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="text-[10px] text-[var(--color-ink-muted)] flex items-center gap-1">
              <User size={10} aria-hidden="true" />
              {clientName}
            </span>
            <span className="text-[10px] text-[var(--color-ink-subtle)]">•</span>
            <span className="text-[10px] font-mono text-[var(--color-ink-muted)] flex items-center gap-1">
              <Car size={10} aria-hidden="true" />
              {vehiclePlate}
            </span>
          </div>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="text-[10px] text-[var(--color-ink-muted)] flex items-center gap-1">
              <CalendarDays size={10} aria-hidden="true" />
              {new Date(booking.start_date).toLocaleDateString("en-US", { month: "short", day: "numeric" })} → {new Date(booking.end_date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
            </span>
            <span className="text-[10px] text-[var(--color-ink-subtle)]">•</span>
            <span className="text-[10px] font-bold text-[var(--color-primary)]">
              {booking.currency_code} {Number(booking.total_amount).toLocaleString()}
            </span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <Modal open={open} onClose={handleClose} title="Generate Invoice" subtitle="Adjust the rental rate or invoice total; reductions are shown as discounts" size="wide">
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
          <div className="p-5 rounded-2xl bg-[var(--color-surface-hover)] border border-[var(--color-surface-border)] space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-[var(--color-ink-muted)] uppercase tracking-wider">Booking Details</span>
              <div className="flex items-center gap-2">
                <span className="px-2 py-1 rounded-full text-[10px] font-bold uppercase bg-[var(--color-surface)] text-[var(--color-ink-muted)]">
                  {billableDays} day{billableDays > 1 ? 's' : ''}
                </span>
                {existingInvoice && (
                  <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase ${getStatusStyle(existingInvoice.status)}`}>
                    {existingInvoice.status}
                  </span>
                )}
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <p className="text-[10px] font-bold text-[var(--color-ink-muted)] uppercase tracking-wider mb-1">Start</p>
                <p className="text-sm font-bold text-[var(--color-ink)]">
                  {new Date(selectedBookingObj.start_date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-[var(--color-ink-muted)] uppercase tracking-wider mb-1">End</p>
                <p className="text-sm font-bold text-[var(--color-ink)]">
                  {new Date(selectedBookingObj.end_date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-[var(--color-ink-muted)] uppercase tracking-wider mb-1">Current Total</p>
                <p className="text-sm font-bold text-[var(--color-ink)]">
                  {selectedBookingObj.currency_code} {Number(selectedBookingObj.total_amount).toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Customization Form */}
        {selectedBookingObj && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-[var(--color-surface-hover)] border border-[var(--color-surface-border)] space-y-2">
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
                    <span className="font-semibold text-[var(--color-ink)]">{formatMoney(rentalOrServiceSubtotal)}</span>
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
                        {otherCharges < 0 ? "− " : ""}{formatMoney(Math.abs(otherCharges))}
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
              {discountAmount > 0 && (
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="text-[var(--color-success-text)]">Discount ({discountPercentDisplay}%)</span>
                  <span className="font-semibold text-[var(--color-success-text)]">− {formatMoney(discountAmount)}</span>
                </div>
              )}
              {priceIncrease > 0 && (
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="text-[var(--color-ink-muted)]">Price increase</span>
                  <span className="font-semibold text-[var(--color-ink)]">+ {formatMoney(priceIncrease)}</span>
                </div>
              )}
              <div className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--color-surface-border)]">
                <span className="text-sm font-bold text-[var(--color-ink)]">Invoice total</span>
                <span className="text-sm font-bold text-[var(--color-ink)]">{formatMoney(amountDue)}</span>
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
                    className={`rounded-xl border-2 p-2.5 text-left text-xs font-semibold transition-all ${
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
                    className={`rounded-xl border-2 p-2.5 text-left text-xs font-semibold transition-all ${
                      priceEditMode === "total"
                        ? "border-[var(--color-primary)] bg-[var(--color-primary)]/5 text-[var(--color-primary)]"
                        : "border-[var(--color-surface-border)] bg-[var(--color-surface)] text-[var(--color-ink-muted)]"
                    }`}
                  >
                    Edit invoice total
                  </button>
                </div>
                <p className="mt-1.5 text-[10px] text-[var(--color-ink-muted)]">
                  Fees and other booking charges remain unchanged.
                </p>
              </div>
            )}

            <div className={`grid gap-3 ${canEditDailyRate ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"}`}>
              {canEditDailyRate && (
                <div>
                  <label className={labelClass}>
                    Adjusted daily rate ({selectedBookingObj.currency_code})
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={adjustedDailyRate}
                    onChange={(e) => handleDailyRateChange(e.target.value)}
                    disabled={priceEditMode !== "daily_rate"}
                    className={`${inputClass} disabled:opacity-60 disabled:cursor-not-allowed`}
                    placeholder="0.00"
                    aria-invalid={priceEditMode === "daily_rate" && !hasValidTargetTotal}
                  />
                </div>
              )}
              <div>
                <label className={labelClass}>
                  Adjusted invoice total ({selectedBookingObj.currency_code})
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={adjustedTotal}
                  onChange={(e) => handleTotalChange(e.target.value)}
                  disabled={canEditDailyRate && priceEditMode !== "total"}
                  className={`${inputClass} disabled:opacity-60 disabled:cursor-not-allowed`}
                  placeholder="0.00"
                  aria-invalid={priceEditMode === "total" && !hasValidTargetTotal}
                />
              </div>
            </div>
            {!hasValidTargetTotal && (
              <p className="-mt-2 text-[10px] text-[var(--color-danger-text)]">
                Enter a non-negative amount with no more than two decimal places.
              </p>
            )}
            {discountAmount > 0 && (
              <p className="-mt-2 text-xs text-[var(--color-ink-muted)]">
                The discount percentage is calculated from the price reduction.
              </p>
            )}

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

            <div>
              <label className={labelClass}>
                Due Date <span className="text-[var(--color-danger)]">*</span>
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className={inputClass}
              />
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
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl text-sm font-semibold text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-ink)] transition-all"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading || !selectedBookingId || !dueDate || !hasValidTargetTotal || discountBelowPaidAmount}
            className="flex w-full sm:w-auto items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] shadow-[var(--shadow-md)] hover:shadow-[var(--shadow-lg)] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? <Loader2 size={14} className="animate-spin" aria-hidden="true" /> : <FileText size={14} aria-hidden="true" />}
            {loading ? "Processing..." : existingInvoice ? "Update Invoice" : "Generate Invoice"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
