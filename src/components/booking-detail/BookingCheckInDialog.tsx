// src/components/booking-detail/BookingCheckInDialog.tsx
// Return the car and check it in: the mileage, any extra charges (staff type each
// one; nothing is charged automatically), and what happens to the deposit.
// A trip that already ended is checked in with the same window.
// Before saving it shows what happens. The numbers come from the server.
"use client";

import { useEffect, useState } from "react";
import { ArrowUUpLeft, Car, Plus, Receipt, Vault, X } from "@phosphor-icons/react";
import EffectList, { Effect } from "@/components/booking-detail/EffectList";
import FormModal from "@/components/forms/FormModal";
import SelectField from "@/components/forms/SelectField";
import TextAreaField from "@/components/forms/TextAreaField";
import TextField from "@/components/forms/TextField";
import Spinner from "@/components/ui/Spinner";
import type { BookingActions, FormFailure } from "@/hooks/booking-detail/useBookingActions";
import { getApiErrorMessage } from "@/lib/api-error";
import { bookingDetailApi, type ChargeInput, type ChargeKind, type CheckInQuote } from "@/lib/api/bookingDetail";
import { CHARGE_OPTIONS } from "@/lib/booking-detail/charges";
import { clientName, dateTime, returnAt, toLocalInput } from "@/lib/booking-detail/format";
import { EARLY_END_OPTIONS } from "@/lib/bookings/earlyEnd";
import { isLate } from "@/lib/bookings/onTime";
import { formatMoney } from "@/lib/fleet/constants";
import type { Booking, EarlyEndReason } from "@/lib/types";
import { km } from "@/lib/km";

interface Row {
  key: number;
  kind: ChargeKind | "";
  amount: string;
  note: string;
}

/** A typed row is ready when it has a type and an amount ("Other" also needs a note). */
const rowReady = (r: Row) => r.kind !== "" && Number(r.amount) > 0 && (r.kind !== "other" || r.note.trim() !== "");

function Effects({ quote }: { quote: CheckInQuote }) {
  const money = (n: number) => formatMoney(n, quote.currency_code);
  const q = quote;
  const hasDeposit = q.deposit_asked > 0 || q.deposit_paid > 0;
  return (
    <EffectList testId="check-in">
      <Effect icon={Car}>
        {q.returning ? "The car is marked as back and free for new bookings. " : ""}
        {q.return_mileage !== null ? (
          <>
            Back at <span className="font-semibold text-ink-primary">{km(q.return_mileage)}</span>
            {q.km_driven !== null ? ` · ${km(q.km_driven)} driven.` : "."}
          </>
        ) : (
          "Type the mileage to see how far it went."
        )}
      </Effect>
      <Effect icon={Receipt}>
        {q.charges_total > 0 ? (
          <>
            Extra charges: <span className="font-semibold text-ink-primary">{money(q.charges_total)}</span>.
          </>
        ) : (
          "No extra charges."
        )}
      </Effect>
      {hasDeposit && (
        <Effect icon={Vault}>
          {q.deposit_paid <= 0 ? (
            <>The deposit wasn&apos;t paid, so there&apos;s none to give back.</>
          ) : q.deposit_used > 0 && q.deposit_back > 0 ? (
            <>
              {money(q.deposit_used)} of the {money(q.deposit_paid)} deposit covers the charges.{" "}
              <span className="font-semibold text-ink-primary">{money(q.deposit_back)} goes back to the client.</span>
            </>
          ) : q.deposit_used > 0 ? (
            <>
              The {money(q.deposit_paid)} deposit covers the charges
              {q.extras_billed > 0 ? `; the other ${money(q.extras_billed)} is billed to the client.` : "."}
            </>
          ) : (
            <>
              <span className="font-semibold text-ink-primary">The {money(q.deposit_paid)} deposit goes back</span> to
              the client.
            </>
          )}
        </Effect>
      )}
      <Effect icon={ArrowUUpLeft}>
        {q.refund_owed > 0 ? (
          <>
            <span className="font-semibold text-ink-primary">You&apos;ll owe the client {money(q.refund_owed)}.</span>{" "}
            Pay it back, then record the refund.
          </>
        ) : q.client_owes > 0 ? (
          <>
            <span className="font-semibold text-ink-primary">The client will owe {money(q.client_owes)}.</span> Their
            payment link asks for it.
          </>
        ) : (
          "Nothing owed either way. The booking closes."
        )}
      </Effect>
    </EffectList>
  );
}

function ChargeRow({
  row,
  currency,
  index,
  errors,
  onChange,
  onRemove,
}: {
  row: Row;
  currency: string;
  index: number;
  errors?: Record<string, string>;
  onChange: (row: Row) => void;
  onRemove: () => void;
}) {
  const option = CHARGE_OPTIONS.find((o) => o.value === row.kind);
  return (
    <li className="rounded-ui border border-surface-border bg-surface p-3" data-charge-row={index}>
      <div className="flex items-start gap-2">
        <div className="grid min-w-0 flex-1 gap-3 sm:grid-cols-2">
          <SelectField
            label="What for?"
            required
            placeholder="Choose"
            options={CHARGE_OPTIONS.map(({ value, label }) => ({ value, label }))}
            value={row.kind}
            onChange={(e) => onChange({ ...row, kind: e.target.value as ChargeKind })}
            error={errors?.[`charges.${index}.kind`]}
          />
          <TextField
            label={`Amount (${currency})`}
            required
            inputMode="decimal"
            type="number"
            min={1}
            step="any"
            value={row.amount}
            onChange={(e) => onChange({ ...row, amount: e.target.value })}
            error={errors?.[`charges.${index}.amount`]}
          />
          <div className="sm:col-span-2">
            <TextField
              label={row.kind === "other" ? "What is it for?" : "Note (optional)"}
              required={row.kind === "other"}
              placeholder={option?.placeholder ?? "e.g. Half a tank short"}
              value={row.note}
              maxLength={300}
              onChange={(e) => onChange({ ...row, note: e.target.value })}
              error={errors?.[`charges.${index}.note`]}
            />
          </div>
        </div>
        <button
          type="button"
          onClick={onRemove}
          aria-label="Remove this charge"
          className="mt-6 rounded-ui p-2 text-ink-muted transition-colors hover:bg-surface-hover hover:text-danger-text"
        >
          <X size={16} weight="bold" aria-hidden="true" />
        </button>
      </div>
    </li>
  );
}

export default function BookingCheckInDialog({ booking, actions }: { booking: Booking; actions: BookingActions }) {
  const open = actions.dialog === "check_in";
  const returning = booking.status === "active";
  const currency = booking.currency_code || "KES";
  const pickup = booking.pickup_mileage ?? null;

  const [mileage, setMileage] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [nextKey, setNextKey] = useState(1);
  const [reason, setReason] = useState<EarlyEndReason | "">("");
  const [note, setNote] = useState("");
  /** A late car: when it came back, in the device's time. */
  const [returnedAt, setReturnedAt] = useState("");
  const [quote, setQuote] = useState<CheckInQuote | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [failure, setFailure] = useState<FormFailure | null>(null);

  useEffect(() => {
    if (!open) return;
    setMileage("");
    setRows([]);
    setReason("");
    setNote("");
    setReturnedAt(toLocalInput(new Date().toISOString()));
    setQuote(null);
    setProblem(null);
    setFailure(null);
  }, [open]);

  const reading = mileage.trim() === "" ? null : Number(mileage);
  const readingValid = reading !== null && Number.isInteger(reading) && reading >= (pickup ?? 0);
  const charges: ChargeInput[] = rows
    .filter(rowReady)
    .map((r) => ({ kind: r.kind as ChargeKind, amount: Number(r.amount), note: r.note.trim() || undefined }));
  const rowsValid = rows.every(rowReady);
  const key = JSON.stringify([readingValid ? reading : null, charges]);

  // Ask the server what checking in would do, shortly after typing stops.
  useEffect(() => {
    if (!open) return;
    let live = true;
    setQuoting(true);
    const timer = setTimeout(async () => {
      try {
        const q = await bookingDetailApi.checkInQuote(booking.id, {
          return_mileage: readingValid ? (reading ?? undefined) : undefined,
          charges,
        });
        if (live) {
          setQuote(q);
          setProblem(null);
        }
      } catch (error) {
        if (live) setProblem(getApiErrorMessage(error, "We couldn't work this out."));
      } finally {
        if (live) setQuoting(false);
      }
    }, 350);
    return () => {
      live = false;
      clearTimeout(timer);
    };
    // `key` stands for the reading and the charges.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, key, booking.id]);

  const late = isLate(booking);
  const agreed = toLocalInput(returnAt(booking));
  // Local date-times compare as text. The server checks the time again.
  const returnedAtValid = !late || (returnedAt >= agreed && returnedAt <= toLocalInput(new Date().toISOString()));
  const needsReason = Boolean(quote?.needs_early_reason);
  const noteRequired = needsReason && reason === "other";
  const chosenReason = EARLY_END_OPTIONS.find((o) => o.value === reason);
  const ready =
    readingValid &&
    returnedAtValid &&
    rowsValid &&
    Boolean(quote) &&
    !quoting &&
    !problem &&
    (!needsReason || reason !== "") &&
    (!noteRequired || note.trim() !== "");

  const readingError =
    failure?.fieldErrors?.return_mileage ??
    (mileage.trim() !== "" && !readingValid
      ? pickup !== null
        ? `Enter a whole number of at least ${km(pickup)} (the reading at pickup).`
        : "Enter a whole number of km."
      : undefined);

  const addRow = () => {
    setRows((r) => [...r, { key: nextKey, kind: "", amount: "", note: "" }]);
    setNextKey((k) => k + 1);
  };

  const submit = async () => {
    if (!ready || reading === null) return;
    setFailure(null);
    const result = await actions.checkIn({
      return_mileage: reading,
      charges,
      note: note.trim() || undefined,
      early_end_reason: needsReason && reason ? reason : undefined,
      returned_at: late ? new Date(returnedAt).toISOString() : undefined,
    });
    if (result) setFailure(result);
  };

  return (
    <FormModal
      open={open}
      onClose={actions.close}
      title={returning ? "Return the car" : "Check the car in"}
      subtitle={`${booking.booking_number ?? `#${booking.id}`} · ${clientName(booking)}`}
      submitLabel={returning ? "Return and check in" : "Check in"}
      submittingLabel="Saving…"
      submitting={actions.busy === "check_in"}
      error={failure && !failure.fieldErrors ? failure.message : null}
      submitDisabled={!ready}
      onSubmit={() => void submit()}
    >
      <div className="space-y-5">
        <TextField
          label="Mileage now (km)"
          required
          inputMode="numeric"
          type="number"
          min={pickup ?? 0}
          step={1}
          value={mileage}
          onChange={(e) => setMileage(e.target.value)}
          error={readingError}
          hint={pickup !== null ? `It went out at ${km(pickup)}.` : "As shown on the dashboard."}
        />

        {late && (
          <TextField
            label="When did it come back?"
            required
            type="datetime-local"
            min={agreed}
            max={toLocalInput(new Date().toISOString())}
            value={returnedAt}
            onChange={(e) => setReturnedAt(e.target.value)}
            error={
              failure?.fieldErrors?.returned_at ??
              (returnedAtValid ? undefined : "Choose a time from the agreed return until now.")
            }
            hint={`It was due back ${dateTime(returnAt(booking))}. Change this if it came back earlier than now.`}
          />
        )}

        {needsReason && (
          <SelectField
            label="Why is the trip ending early?"
            required
            placeholder="Choose a reason"
            options={EARLY_END_OPTIONS.map(({ value, label }) => ({ value, label }))}
            value={reason}
            onChange={(e) => setReason(e.target.value as EarlyEndReason)}
            hint={chosenReason?.hint ?? "It's due back later, so say why it's back now."}
          />
        )}

        <fieldset>
          <legend className="mb-1 text-sm font-semibold text-ink-primary">Extra charges</legend>
          <p className="mb-3 text-sm text-ink-muted">
            Fuel, damage, a late return… Add each one you agreed with the client. Leave it empty if there are none.
          </p>
          {rows.length > 0 && (
            <ul className="mb-3 space-y-3" data-charge-rows>
              {rows.map((row, i) => (
                <ChargeRow
                  key={row.key}
                  row={row}
                  index={i}
                  currency={currency}
                  errors={failure?.fieldErrors}
                  onChange={(next) => setRows((all) => all.map((r) => (r.key === row.key ? next : r)))}
                  onRemove={() => setRows((all) => all.filter((r) => r.key !== row.key))}
                />
              ))}
            </ul>
          )}
          <button
            type="button"
            onClick={addRow}
            className="inline-flex items-center gap-2 rounded-ui border border-surface-border bg-surface px-3 py-2 text-sm font-semibold text-ink-primary transition-colors hover:bg-surface-hover"
          >
            <Plus size={16} weight="bold" aria-hidden="true" /> Add a charge
          </button>
        </fieldset>

        {problem ? (
          <p className="rounded-ui border border-danger-border bg-danger-bg p-3 text-sm text-danger-text" role="alert">
            {problem}
          </p>
        ) : !quote ? (
          <div className="flex justify-center py-6">
            <Spinner size="md" label="Working it out" />
          </div>
        ) : (
          <Effects quote={quote} />
        )}

        <TextAreaField
          label={noteRequired ? "Why is it ending early?" : "Notes on the car (optional)"}
          required={noteRequired}
          placeholder="e.g. Small scratch on the rear bumper, no charge"
          value={note}
          maxLength={500}
          rows={3}
          onChange={(e) => setNote(e.target.value)}
          error={failure?.fieldErrors?.note}
        />
      </div>
    </FormModal>
  );
}
