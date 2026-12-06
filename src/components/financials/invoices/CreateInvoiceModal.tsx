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

  const [discountPercent, setDiscountPercent] = useState("0");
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
      if (invoice.booking_id !== null) invoiceMap.set(invoice.booking_id, invoice);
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

  const existingInvoice = invoices.find((inv) => inv.booking_id === selectedBookingId);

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

  const grossAmount = selectedBookingObj
    ? Number(selectedBookingObj.total_amount) || 0
    : 0;
  const parsedDiscountPercent = discountPercent.trim() ? Number(discountPercent) : NaN;
  const validDiscountPercent =
    Number.isFinite(parsedDiscountPercent) &&
    parsedDiscountPercent >= 0 &&
    parsedDiscountPercent <= 100 &&
    !/\.\d{3,}$/.test(discountPercent.trim());
  const discountAmount = validDiscountPercent
    ? Math.round((grossAmount * parsedDiscountPercent / 100 + Number.EPSILON) * 100) / 100
    : 0;
  const amountDue = Math.max(0, grossAmount - discountAmount);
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
  const formatMoney = (amount: number) =>
    `${selectedBookingObj?.currency_code || "KES"} ${amount.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  // ✅ Pre-fill form when booking changes
  useEffect(() => {
    if (selectedBookingObj) {
      setDiscountPercent(String(existingInvoice?.discount_percent ?? 0));
      setDiscountReason(existingInvoice?.discount_reason || "");
      setDueDate((existingInvoice?.due_date || selectedBookingObj.end_date).split('T')[0]);
      setNotes(existingInvoice?.notes || `Auto-generated for Booking #${selectedBookingObj.booking_number}`);
    } else {
      setDiscountPercent("0");
      setDiscountReason("");
      setDueDate("");
      setNotes("");
    }
  }, [selectedBookingObj, existingInvoice]);

  const handleSubmit = async () => {
    if (!selectedBookingId || !dueDate || !validDiscountPercent) {
      toast.error("Enter a discount percentage between 0 and 100");
      return;
    }

    setLoading(true);
    try {
      const payload: GenerateInvoicePayload = {
        discount_percent: parsedDiscountPercent,
        discount_reason: discountReason.trim() || undefined,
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
    <Modal open={open} onClose={handleClose} title="Generate Invoice" subtitle="Apply a discount without changing the booking rate or add-ons" size="wide">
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
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="text-[var(--color-ink-muted)]">
                  {selectedBookingObj.service_type === "selfdrive"
                    ? `Vehicle rental · ${formatMoney(effectiveDailyRate)} × ${billableDays} day${billableDays === 1 ? "" : "s"}`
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
              <div className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--color-surface-border)] text-xs">
                <span className="font-bold text-[var(--color-ink)]">Subtotal before discount</span>
                <span className="font-bold text-[var(--color-ink)]">{formatMoney(grossAmount)}</span>
              </div>
              {validDiscountPercent && parsedDiscountPercent > 0 && (
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="text-[var(--color-success-text)]">Discount ({parsedDiscountPercent}%)</span>
                  <span className="font-semibold text-[var(--color-success-text)]">− {formatMoney(discountAmount)}</span>
                </div>
              )}
              <div className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--color-surface-border)]">
                <span className="text-sm font-bold text-[var(--color-ink)]">Total due</span>
                <span className="text-sm font-bold text-[var(--color-ink)]">{formatMoney(amountDue)}</span>
              </div>
            </div>

            <div>
              <label className={labelClass}>
                Discount percentage <span className="text-[var(--color-danger)]">*</span>
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  value={discountPercent}
                  onChange={(e) => setDiscountPercent(e.target.value)}
                  className={`${inputClass} pr-10`}
                  placeholder="0"
                  aria-invalid={!validDiscountPercent}
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-[var(--color-ink-muted)]">%</span>
              </div>
              {!validDiscountPercent && (
                <p className="mt-1 text-[10px] text-[var(--color-danger-text)]">
                  Enter a percentage between 0 and 100.
                </p>
              )}
            </div>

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
            disabled={loading || !selectedBookingId || !dueDate || !validDiscountPercent}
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
