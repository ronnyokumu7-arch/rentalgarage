// src/components/booking-detail/BookingPaymentDialogs.tsx
// Recording money that arrived, and turning down a payment the client reported
// that never came.
"use client";

import { useEffect, useState } from "react";
import FormModal from "@/components/forms/FormModal";
import SelectField from "@/components/forms/SelectField";
import TextField from "@/components/forms/TextField";
import type { BookingActions, FormFailure } from "@/hooks/booking-detail/useBookingActions";
import type { StaffPaymentMethod } from "@/lib/api/bookingDetail";
import { clientName } from "@/lib/booking-detail/format";
import {
  invoicePurpose,
  PAYMENT_METHOD_LABEL,
  STAFF_PAYMENT_METHODS,
  type BookingMoney,
} from "@/lib/booking-detail/money";
import { formatMoney } from "@/lib/fleet/constants";
import type { Booking } from "@/lib/types";

function RecordPaymentDialog({
  booking,
  money,
  actions,
}: {
  booking: Booking;
  money: BookingMoney;
  actions: BookingActions;
}) {
  const open = actions.dialog === "record_payment";
  // Rent, deposit and extra charges are separate bills: the money goes against one.
  const bills = money.openInvoices;
  const [billId, setBillId] = useState<number | null>(null);
  const bill = bills.find((b) => b.id === billId) ?? bills[0] ?? null;
  const left = bill ? Math.max(0, bill.amount_due - bill.amount_paid) : money.clientOwes;
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<StaffPaymentMethod>("mpesa");
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [failure, setFailure] = useState<FormFailure | null>(null);

  useEffect(() => {
    if (!open) return;
    setBillId(bills[0]?.id ?? null);
    setMethod("mpesa");
    setReference("");
    setNote("");
    setFailure(null);
    // Reset only when the window opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // The amount starts at what's left on the chosen bill.
  useEffect(() => {
    if (open) setAmount(left ? String(left) : "");
  }, [open, left, bill?.id]);

  const value = Number(amount);
  const needsReference = STAFF_PAYMENT_METHODS.find((m) => m.value === method)?.needsReference ?? false;
  const tooMuch = value > left;
  const amountError =
    failure?.fieldErrors?.amount ??
    (tooMuch ? `That's more than the ${formatMoney(left, money.currency)} left to pay.` : undefined);
  const ready = value > 0 && !tooMuch && (!needsReference || reference.trim().length >= 4);

  const submit = async () => {
    setFailure(null);
    const result = await actions.recordPayment(
      {
        amount: value,
        method,
        reference: reference.trim() ? reference.trim().toUpperCase() : undefined,
        notes: note.trim() || undefined,
        currency_code: money.currency,
      },
      bill?.id
    );
    if (result) setFailure(result);
  };

  return (
    <FormModal
      open={open}
      onClose={actions.close}
      title="Record a payment"
      subtitle={`${clientName(booking)} · ${formatMoney(left, money.currency)} left to pay`}
      submitLabel="Record payment"
      submittingLabel="Recording…"
      submitting={actions.busy === "record_payment"}
      error={failure && !failure.fieldErrors ? failure.message : null}
      submitDisabled={!ready}
      onSubmit={() => void submit()}
    >
      <div className="space-y-4">
        {bills.length > 1 && (
          <SelectField
            label="What is it for?"
            required
            value={String(bill?.id ?? "")}
            onChange={(e) => setBillId(Number(e.target.value))}
            options={bills.map((b) => ({
              value: String(b.id),
              label: `${invoicePurpose(b)} · ${formatMoney(b.amount_due - b.amount_paid, b.currency_code)} left`,
            }))}
          />
        )}
        <TextField
          label={`Amount received (${money.currency})`}
          required
          inputMode="decimal"
          type="number"
          min={1}
          step="any"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          error={amountError}
          hint={
            left > 0 && value < left && value > 0
              ? `${formatMoney(left - value, money.currency)} will still be owed.`
              : undefined
          }
        />
        <SelectField
          label="How did it arrive?"
          required
          value={method}
          onChange={(e) => setMethod(e.target.value as StaffPaymentMethod)}
          options={STAFF_PAYMENT_METHODS.map(({ value: v, label }) => ({ value: v, label }))}
        />
        {needsReference && (
          <TextField
            label={method === "mpesa" ? "M-Pesa code" : "Transaction reference"}
            required
            placeholder={method === "mpesa" ? "e.g. SLK4H7Q2XB" : "As shown on the statement"}
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            error={failure?.fieldErrors?.reference ? failure.message : undefined}
            hint="So anyone can match it to the statement later."
          />
        )}
        <TextField
          label="Note (optional)"
          placeholder="e.g. Paid at the office by her brother"
          value={note}
          maxLength={500}
          onChange={(e) => setNote(e.target.value)}
        />
        <p className="text-sm text-ink-muted">
          It counts straight away. Only record money you can see in your till, bank or hand.
        </p>
      </div>
    </FormModal>
  );
}

function RejectPaymentDialog({ actions }: { actions: BookingActions }) {
  const open = actions.dialog === "reject_payment";
  const payment = actions.rejecting;
  const [reason, setReason] = useState("");
  const [failure, setFailure] = useState<FormFailure | null>(null);
  useEffect(() => {
    if (open) {
      setReason("");
      setFailure(null);
    }
  }, [open]);

  const submit = async () => {
    setFailure(null);
    const result = await actions.rejectPayment(reason.trim());
    if (result) setFailure(result);
  };

  return (
    <FormModal
      open={open}
      onClose={actions.close}
      title="Turn down this payment?"
      subtitle={
        payment
          ? `${formatMoney(payment.amount, payment.currency_code)} by ${PAYMENT_METHOD_LABEL[payment.method] ?? "payment"}${
              payment.reference ? ` · ${payment.reference}` : ""
            }`
          : undefined
      }
      submitLabel="Turn it down"
      submittingLabel="Saving…"
      submitting={actions.busy === "reject_payment"}
      tone="danger"
      error={failure && !failure.fieldErrors ? failure.message : null}
      submitDisabled={reason.trim().length < 3}
      onSubmit={() => void submit()}
    >
      <div className="space-y-4">
        <TextField
          label="Why? The team sees this on the booking"
          required
          placeholder="e.g. Not on our M-Pesa statement"
          value={reason}
          maxLength={300}
          onChange={(e) => setReason(e.target.value)}
          error={failure?.fieldErrors?.reason}
        />
        <p className="text-sm text-ink-muted">
          Nothing is added to what the client paid. The report is kept as a record, and the client can report the
          payment again from their link.
        </p>
      </div>
    </FormModal>
  );
}

export default function BookingPaymentDialogs({
  booking,
  money,
  actions,
}: {
  booking: Booking;
  money: BookingMoney;
  actions: BookingActions;
}) {
  return (
    <>
      <RecordPaymentDialog booking={booking} money={money} actions={actions} />
      <RejectPaymentDialog actions={actions} />
    </>
  );
}
