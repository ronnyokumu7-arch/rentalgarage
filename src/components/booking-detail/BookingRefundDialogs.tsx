// src/components/booking-detail/BookingRefundDialogs.tsx
// Recording money paid back to the client, deciding not to refund (agreed with the
// client), and undoing either. Each is its own record: the client's original payment
// is never changed.
"use client";

import { useEffect, useState } from "react";
import FormModal from "@/components/forms/FormModal";
import SelectField from "@/components/forms/SelectField";
import TextField from "@/components/forms/TextField";
import type { BookingActions, FormFailure } from "@/hooks/booking-detail/useBookingActions";
import type { StaffPaymentMethod } from "@/lib/api/bookingDetail";
import { clientName } from "@/lib/booking-detail/format";
import { PAYMENT_METHOD_LABEL, STAFF_PAYMENT_METHODS, type BookingMoney } from "@/lib/booking-detail/money";
import { formatMoney } from "@/lib/fleet/constants";
import type { Booking } from "@/lib/types";

function RecordRefundDialog({
  booking,
  money,
  actions,
}: {
  booking: Booking;
  money: BookingMoney;
  actions: BookingActions;
}) {
  const open = actions.dialog === "record_refund";
  const owed = money.refundOwed;
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<StaffPaymentMethod>("mpesa");
  const [reference, setReference] = useState("");
  const [reason, setReason] = useState("");
  const [failure, setFailure] = useState<FormFailure | null>(null);

  useEffect(() => {
    if (!open) return;
    setAmount(owed ? String(owed) : "");
    setMethod("mpesa");
    setReference("");
    setReason("");
    setFailure(null);
  }, [open, owed]);

  const value = Number(amount);
  const needsReference = STAFF_PAYMENT_METHODS.find((m) => m.value === method)?.needsReference ?? false;
  const tooMuch = value > owed;
  const amountError =
    failure?.fieldErrors?.amount ??
    (tooMuch ? `That's more than the ${formatMoney(owed, money.currency)} owed back.` : undefined);
  const ready = value > 0 && !tooMuch && (!needsReference || reference.trim().length >= 4);
  const after =
    value > 0 && !tooMuch
      ? value < owed
        ? `After this, ${formatMoney(owed - value, money.currency)} is still owed back.`
        : "After this, nothing more is owed back. The booking's money is settled."
      : null;

  const submit = async () => {
    setFailure(null);
    const result = await actions.recordRefund({
      amount: value,
      method,
      reference: reference.trim() ? reference.trim().toUpperCase() : undefined,
      reason: reason.trim() || undefined,
    });
    if (result) setFailure(result);
  };

  return (
    <FormModal
      open={open}
      onClose={actions.close}
      title="Record money paid back"
      subtitle={`${clientName(booking)} · ${formatMoney(owed, money.currency)} owed back`}
      submitLabel="Record refund"
      submittingLabel="Recording…"
      submitting={actions.busy === "record_refund"}
      error={failure && !failure.fieldErrors ? failure.message : null}
      submitDisabled={!ready}
      onSubmit={() => void submit()}
    >
      <div className="space-y-4">
        <TextField
          label={`Amount paid back (${money.currency})`}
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
          label="Why? (optional)"
          placeholder="e.g. Trip shortened by 2 days"
          value={reason}
          maxLength={300}
          onChange={(e) => setReason(e.target.value)}
        />
        {after && <p className="text-sm font-medium text-ink-primary">{after}</p>}
        <p className="text-sm text-ink-muted">
          Send the money first, then record it. The client&apos;s original payment stays as it was.
        </p>
      </div>
    </FormModal>
  );
}

/** The agency keeps some or all of what is owed back. No money moves; the reason is saved. */
function KeepMoneyDialog({
  booking,
  money,
  actions,
}: {
  booking: Booking;
  money: BookingMoney;
  actions: BookingActions;
}) {
  const open = actions.dialog === "keep_refund";
  const owed = money.refundOwed;
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [failure, setFailure] = useState<FormFailure | null>(null);

  useEffect(() => {
    if (!open) return;
    setAmount(owed ? String(owed) : "");
    setReason("");
    setFailure(null);
  }, [open, owed]);

  const value = Number(amount);
  const tooMuch = value > owed;
  const amountError =
    failure?.fieldErrors?.amount ??
    (tooMuch ? `That's more than the ${formatMoney(owed, money.currency)} owed back.` : undefined);
  const ready = value > 0 && !tooMuch && reason.trim().length >= 3;
  const after =
    value > 0 && !tooMuch
      ? value < owed
        ? `${formatMoney(owed - value, money.currency)} is still owed back after this.`
        : "Nothing is owed back after this."
      : null;

  const submit = async () => {
    setFailure(null);
    const result = await actions.keepMoney({ amount: value, reason: reason.trim() });
    if (result) setFailure(result);
  };

  return (
    <FormModal
      open={open}
      onClose={actions.close}
      title="Don't refund"
      subtitle={`${clientName(booking)} · ${formatMoney(owed, money.currency)} owed back`}
      submitLabel="Keep the money"
      submittingLabel="Saving…"
      submitting={actions.busy === "keep_refund"}
      error={failure && !failure.fieldErrors ? failure.message : null}
      submitDisabled={!ready}
      onSubmit={() => void submit()}
    >
      <div className="space-y-4">
        <TextField
          label={`Amount you keep (${money.currency})`}
          required
          inputMode="decimal"
          type="number"
          min={1}
          step="any"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          error={amountError}
          hint="All of it, or part if you agreed to refund the rest."
        />
        <TextField
          label="Why? The team sees this on the booking"
          required
          placeholder="e.g. Agreed with the client on the phone"
          value={reason}
          maxLength={300}
          onChange={(e) => setReason(e.target.value)}
          error={failure?.fieldErrors?.reason}
        />
        {after && <p className="text-sm font-medium text-ink-primary">{after}</p>}
        <p className="text-sm text-ink-muted">
          No money moves. The amount stops showing as owed back, and you can undo this later.
        </p>
      </div>
    </FormModal>
  );
}

function UndoRefundDialog({ actions }: { actions: BookingActions }) {
  const open = actions.dialog === "void_refund";
  const refund = actions.undoing;
  const isKept = refund?.kind === "kept";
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
    const result = await actions.undoRefund(reason.trim());
    if (result) setFailure(result);
  };

  return (
    <FormModal
      open={open}
      onClose={actions.close}
      title={isKept ? "Owe this money back again?" : "Undo this refund?"}
      subtitle={
        refund && isKept
          ? `${formatMoney(refund.amount, refund.currency_code)} kept, no refund`
          : refund
            ? `${formatMoney(refund.amount, refund.currency_code)} by ${PAYMENT_METHOD_LABEL[refund.method ?? ""] ?? "refund"}${
                refund.reference ? ` · ${refund.reference}` : ""
              }`
            : undefined
      }
      submitLabel={isKept ? "Undo" : "Undo refund"}
      submittingLabel="Saving…"
      submitting={actions.busy === "void_refund"}
      tone="danger"
      error={failure && !failure.fieldErrors ? failure.message : null}
      submitDisabled={reason.trim().length < 3}
      onSubmit={() => void submit()}
    >
      <div className="space-y-4">
        <TextField
          label="Why? The team sees this on the booking"
          required
          placeholder={isKept ? "e.g. We agreed to refund after all" : "e.g. Recorded on the wrong booking"}
          value={reason}
          maxLength={300}
          onChange={(e) => setReason(e.target.value)}
          error={failure?.fieldErrors?.reason}
        />
        <p className="text-sm text-ink-muted">
          {isKept
            ? "It stays on record marked as undone, and the money shows as owed back again."
            : "Only undo a refund that never went out. It stays on record marked as undone, and the money shows as owed back again."}
        </p>
      </div>
    </FormModal>
  );
}

export default function BookingRefundDialogs({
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
      <RecordRefundDialog booking={booking} money={money} actions={actions} />
      <KeepMoneyDialog booking={booking} money={money} actions={actions} />
      <UndoRefundDialog actions={actions} />
    </>
  );
}
