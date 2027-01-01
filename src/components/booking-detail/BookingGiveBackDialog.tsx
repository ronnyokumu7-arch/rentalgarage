// src/components/booking-detail/BookingGiveBackDialog.tsx
// Give a client money back when nothing is owed: a late car, a complaint. The
// booking's price drops by that much (a discount, with the reason) and the refund
// is recorded in the same save, so the invoice still shows what the client paid for.
"use client";

import { useEffect, useState } from "react";
import FormModal from "@/components/forms/FormModal";
import SelectField from "@/components/forms/SelectField";
import TextField from "@/components/forms/TextField";
import type { FormFailure } from "@/hooks/booking-detail/useBookingActions";
import type { GiveBack } from "@/hooks/booking-detail/useGiveBack";
import type { StaffPaymentMethod } from "@/lib/api/bookingDetail";
import { clientName } from "@/lib/booking-detail/format";
import { STAFF_PAYMENT_METHODS, type BookingMoney } from "@/lib/booking-detail/money";
import { formatMoney } from "@/lib/fleet/constants";
import type { Booking } from "@/lib/types";

export default function BookingGiveBackDialog({
  booking,
  money,
  giveBack,
}: {
  booking: Booking;
  money: BookingMoney;
  giveBack: GiveBack;
}) {
  const { open } = giveBack;
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<StaffPaymentMethod>("mpesa");
  const [reference, setReference] = useState("");
  const [reason, setReason] = useState("");
  const [failure, setFailure] = useState<FormFailure | null>(null);

  useEffect(() => {
    if (!open) return;
    setAmount("");
    setMethod("mpesa");
    setReference("");
    setReason("");
    setFailure(null);
  }, [open]);

  const value = Number(amount);
  const price = money.rent;
  const needsReference = STAFF_PAYMENT_METHODS.find((m) => m.value === method)?.needsReference ?? false;
  const tooMuch = value > price;
  const amountError =
    failure?.fieldErrors?.amount ??
    (tooMuch ? `That's more than the booking's price of ${formatMoney(price, money.currency)}.` : undefined);
  const ready = value > 0 && !tooMuch && reason.trim().length >= 3 && (!needsReference || reference.trim().length >= 4);

  const submit = async () => {
    setFailure(null);
    const result = await giveBack.submit({
      amount: value,
      method,
      reference: reference.trim() ? reference.trim().toUpperCase() : undefined,
      reason: reason.trim(),
    });
    if (result) setFailure(result);
  };

  return (
    <FormModal
      open={open}
      onClose={giveBack.close}
      title="Give money back"
      subtitle={`${clientName(booking)} · paid in full`}
      submitLabel="Give it back"
      submittingLabel="Saving…"
      submitting={giveBack.busy}
      error={failure && !failure.fieldErrors ? failure.message : null}
      submitDisabled={!ready}
      onSubmit={() => void submit()}
    >
      <div className="space-y-4">
        <p className="text-sm text-ink-muted">
          For a late car, a complaint or anything you agreed with the client. The booking&apos;s price goes down by this
          amount, with your reason, so the invoice still matches what the client paid for.
        </p>
        <TextField
          label={`Amount to give back (${money.currency})`}
          required
          inputMode="decimal"
          type="number"
          min={1}
          step="any"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          error={amountError}
        />
        <SelectField
          label="How did you pay it back?"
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
            error={failure?.fieldErrors?.reference}
            hint="So the client can check it arrived."
          />
        )}
        <TextField
          label="Why? The client sees this on the invoice"
          required
          placeholder="e.g. The car was 3 hours late"
          value={reason}
          maxLength={300}
          onChange={(e) => setReason(e.target.value)}
          error={failure?.fieldErrors?.reason}
        />
        {value > 0 && !tooMuch && (
          <p className="text-sm font-medium text-ink-primary">
            The price goes from {formatMoney(price, money.currency)} to {formatMoney(price - value, money.currency)},
            and {formatMoney(value, money.currency)} is recorded as paid back.
          </p>
        )}
        <p className="text-sm text-ink-muted">Send the money first, then record it here.</p>
      </div>
    </FormModal>
  );
}
