// src/components/booking-detail/BookingCloseoutDialogs.tsx
// Small windows around the close-out: change the deposit (before check-in), add a
// charge found later (after check-in), and remove a charge added by mistake.
"use client";

import { useEffect, useState } from "react";
import FormModal from "@/components/forms/FormModal";
import SelectField from "@/components/forms/SelectField";
import TextField from "@/components/forms/TextField";
import type { BookingActions, FormFailure } from "@/hooks/booking-detail/useBookingActions";
import type { ChargeKind } from "@/lib/api/bookingDetail";
import { CHARGE_OPTIONS } from "@/lib/booking-detail/charges";
import { clientName } from "@/lib/booking-detail/format";
import type { BookingMoney } from "@/lib/booking-detail/money";
import { formatMoney } from "@/lib/fleet/constants";
import type { Booking } from "@/lib/types";

function DepositDialog({
  booking,
  money,
  actions,
}: {
  booking: Booking;
  money: BookingMoney;
  actions: BookingActions;
}) {
  const open = actions.dialog === "deposit";
  const current = Number(booking.deposit_amount ?? 0);
  const paid = money.depositPaid;
  const [amount, setAmount] = useState("");
  const [failure, setFailure] = useState<FormFailure | null>(null);

  useEffect(() => {
    if (!open) return;
    setAmount(String(current));
    setFailure(null);
  }, [open, current]);

  const value = amount.trim() === "" ? NaN : Number(amount);
  const tooLow = value < paid;
  const valid = Number.isFinite(value) && value >= 0 && !tooLow;
  const error =
    failure?.fieldErrors?.amount ??
    (tooLow ? `The client already paid ${formatMoney(paid, money.currency)} of it, so it can't be less.` : undefined);

  const submit = async () => {
    if (!valid) return;
    setFailure(null);
    const result = await actions.setDeposit(value);
    if (result) setFailure(result);
  };

  return (
    <FormModal
      open={open}
      onClose={actions.close}
      title="Change the deposit"
      subtitle={`${clientName(booking)} · now ${formatMoney(current, money.currency)}`}
      submitLabel="Save deposit"
      submittingLabel="Saving…"
      submitting={actions.busy === "deposit"}
      error={failure && !failure.fieldErrors ? failure.message : null}
      submitDisabled={!valid || value === current}
      onSubmit={() => void submit()}
    >
      <div className="space-y-4">
        <TextField
          label={`Deposit (${money.currency})`}
          required
          inputMode="decimal"
          type="number"
          min={paid}
          step="any"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          error={error}
          hint="0 for no deposit. The client's payment link shows it next to the rent."
        />
        <p className="text-sm text-ink-muted">
          The deposit is held for the client. When the car comes back it covers any extra charges, and the rest goes
          back to them.
        </p>
      </div>
    </FormModal>
  );
}

function AddChargeDialog({ booking, actions }: { booking: Booking; actions: BookingActions }) {
  const open = actions.dialog === "add_charge";
  const currency = booking.currency_code || "KES";
  const [kind, setKind] = useState<ChargeKind | "">("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [failure, setFailure] = useState<FormFailure | null>(null);

  useEffect(() => {
    if (!open) return;
    setKind("");
    setAmount("");
    setNote("");
    setFailure(null);
  }, [open]);

  const value = Number(amount);
  const ready = kind !== "" && value > 0 && (kind !== "other" || note.trim() !== "");
  const option = CHARGE_OPTIONS.find((o) => o.value === kind);

  const submit = async () => {
    if (!ready) return;
    setFailure(null);
    const result = await actions.addCharge({ kind, amount: value, note: note.trim() || undefined });
    if (result) setFailure(result);
  };

  return (
    <FormModal
      open={open}
      onClose={actions.close}
      title="Add a charge"
      subtitle={`${booking.booking_number ?? `#${booking.id}`} · ${clientName(booking)}`}
      submitLabel="Add charge"
      submittingLabel="Adding…"
      submitting={actions.busy === "add_charge"}
      error={failure && !failure.fieldErrors ? failure.message : null}
      submitDisabled={!ready}
      onSubmit={() => void submit()}
    >
      <div className="space-y-4">
        <SelectField
          label="What for?"
          required
          placeholder="Choose"
          options={CHARGE_OPTIONS.map(({ value: v, label }) => ({ value: v, label }))}
          value={kind}
          onChange={(e) => setKind(e.target.value as ChargeKind)}
        />
        <TextField
          label={`Amount (${currency})`}
          required
          inputMode="decimal"
          type="number"
          min={1}
          step="any"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          error={failure?.fieldErrors?.amount}
        />
        <TextField
          label={kind === "other" ? "What is it for?" : "Note (optional)"}
          required={kind === "other"}
          placeholder={option?.placeholder ?? "e.g. Speeding fine that arrived later"}
          value={note}
          maxLength={300}
          onChange={(e) => setNote(e.target.value)}
          error={failure?.fieldErrors?.note}
        />
        <p className="text-sm text-ink-muted">
          Any deposit still held covers it first. The rest is added to the client&apos;s bill for extra charges.
        </p>
      </div>
    </FormModal>
  );
}

function RemoveChargeDialog({ currency, actions }: { currency: string; actions: BookingActions }) {
  const open = actions.dialog === "void_charge";
  const charge = actions.removingCharge;
  const [reason, setReason] = useState("");
  const [failure, setFailure] = useState<FormFailure | null>(null);

  useEffect(() => {
    if (!open) return;
    setReason("");
    setFailure(null);
  }, [open]);

  const submit = async () => {
    setFailure(null);
    const result = await actions.removeCharge(reason.trim());
    if (result) setFailure(result);
  };

  return (
    <FormModal
      open={open}
      onClose={actions.close}
      title="Remove this charge?"
      subtitle={charge ? `${charge.label} · ${formatMoney(charge.amount, currency)}` : undefined}
      submitLabel="Remove charge"
      submittingLabel="Saving…"
      submitting={actions.busy === "void_charge"}
      tone="danger"
      error={failure && !failure.fieldErrors ? failure.message : null}
      submitDisabled={reason.trim().length < 3}
      onSubmit={() => void submit()}
    >
      <div className="space-y-4">
        <TextField
          label="Why? The team sees this on the booking"
          required
          placeholder="e.g. Added to the wrong booking"
          value={reason}
          maxLength={300}
          onChange={(e) => setReason(e.target.value)}
          error={failure?.fieldErrors?.reason}
        />
        <p className="text-sm text-ink-muted">
          It stays on record marked as removed. The deposit and the client&apos;s bill are worked out again.
        </p>
      </div>
    </FormModal>
  );
}

export default function BookingCloseoutDialogs({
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
      <DepositDialog booking={booking} money={money} actions={actions} />
      <AddChargeDialog booking={booking} actions={actions} />
      <RemoveChargeDialog currency={money.currency} actions={actions} />
    </>
  );
}
