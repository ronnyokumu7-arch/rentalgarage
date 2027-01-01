// src/components/booking-detail/BookingCancelDialog.tsx
// Guided cancel: pick why → the agency's rule suggests a fee → see exactly what
// happens to the car, the invoice, the contract and the money → confirm.
// The numbers come from the server (same rule the cancel itself uses).
"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowUUpLeft, Car, FileText, Receipt, WarningCircle } from "@phosphor-icons/react";
import ChoiceCard from "@/components/booking-detail/ChoiceCard";
import EffectList, { Effect } from "@/components/booking-detail/EffectList";
import RefundChoice, {
  NO_REFUND_PICK,
  RefundOutcome,
  refundAmount,
  type RefundPick,
} from "@/components/booking-detail/RefundChoice";
import FormModal from "@/components/forms/FormModal";
import TextField from "@/components/forms/TextField";
import Spinner from "@/components/ui/Spinner";
import type { BookingActions, FormFailure } from "@/hooks/booking-detail/useBookingActions";
import { bookingDetailApi, type CancelPreview } from "@/lib/api/bookingDetail";
import { clientName } from "@/lib/booking-detail/format";
import { NO_CENTS } from "@/lib/whole-money";
import { formatMoney } from "@/lib/fleet/constants";
import type { Booking, CancellationReason } from "@/lib/types";

const REASONS: { value: CancellationReason; label: string }[] = [
  { value: "client_cancelled", label: "The client cancelled" },
  { value: "no_show", label: "The client didn't show up" },
  { value: "agency_cancelled", label: "We cancelled it" },
];

/** After cancelling for this fee: what's overpaid (the most that can go back) and
 *  what the client still owes. The deposit is voided; what came in on it covers the
 *  fee still owed, and the rest goes back. Mirrors the server's owed_both_ways(). */
function outcome(preview: CancelPreview, fee: number) {
  if (preview.booking_received === undefined) {
    const net = preview.kept - (preview.kept_no_refund ?? 0) - fee;
    return { overpaid: Math.max(0, net), owes: Math.max(0, -net) };
  }
  // The deposit that came in covers what's still owed on the booking (never the other way).
  const b = fee - preview.booking_received;
  const held = preview.deposit_received ?? 0;
  const back = Math.max(0, -b) + Math.max(0, held - Math.max(0, b));
  const settled = preview.settled_back ?? 0;
  return {
    overpaid: Math.max(0, back - settled),
    owes: Math.max(0, b - held) + Math.max(0, settled - back),
  };
}

/** What confirming will do, in plain words. Mirrors the server's settle(). */
function Effects({ preview, fee, refund }: { preview: CancelPreview; fee: number; refund: number | null }) {
  const money = (n: number) => formatMoney(n, preview.currency_code);
  const { overpaid, owes } = outcome(preview, fee);
  return (
    <EffectList testId="cancel">
      <Effect icon={Car}>The car is freed for these dates.</Effect>
      <Effect icon={Receipt}>
        {fee > 0
          ? `The invoice is changed to the ${money(fee)} cancellation fee.`
          : preview.open_invoices > 0
            ? "The invoice is cancelled and its payment link stops working."
            : "Nothing is billed."}
      </Effect>
      {preview.has_contract && (
        <Effect icon={FileText}>
          {preview.contract_signed
            ? "The signed contract is kept as the record of what was agreed."
            : "The unsigned contract is cancelled and its signing link stops working."}
        </Effect>
      )}
      <Effect icon={ArrowUUpLeft}>
        {overpaid > 0 || owes > 0 ? (
          <>
            {overpaid > 0 && <RefundOutcome overpaid={overpaid} refund={refund} currency={preview.currency_code} />}
            {owes > 0 && (
              <>
                {overpaid > 0 ? " " : ""}
                <span className="font-semibold text-ink-primary">The client still owes {money(owes)}.</span> Their
                payment link asks for the fee only.
              </>
            )}
          </>
        ) : preview.kept > 0 ? (
          `The ${money(preview.kept)} already paid covers the fee. Nothing owed either way.`
        ) : (
          "No money changes hands."
        )}
      </Effect>
    </EffectList>
  );
}

/** What the client paid above the fee (the most that can go back). */
const overpaidOf = (preview: CancelPreview, fee: number) => outcome(preview, fee).overpaid;

export default function BookingCancelDialog({ booking, actions }: { booking: Booking; actions: BookingActions }) {
  const open = actions.dialog === "cancel";
  const [reason, setReason] = useState<CancellationReason | null>(null);
  const [fee, setFee] = useState("");
  const [note, setNote] = useState("");
  const [pick, setPick] = useState<RefundPick>(NO_REFUND_PICK);
  const [failure, setFailure] = useState<FormFailure | null>(null);

  // Not tied to live sync: the numbers must not move while someone is deciding.
  const query = useQuery({
    queryKey: ["booking-cancel-preview", booking.id],
    queryFn: () => bookingDetailApi.cancelPreview(booking.id),
    enabled: open,
    staleTime: 0,
  });
  const { refetch } = query;
  const preview = open ? (query.data ?? null) : null;

  useEffect(() => {
    if (!open) return;
    setReason(null);
    setFee("");
    setNote("");
    setPick(NO_REFUND_PICK);
    setFailure(null);
    void refetch();
  }, [open, refetch]);

  const option = (r: CancellationReason) => preview?.options.find((o) => o.reason === r);
  const choose = (r: CancellationReason) => {
    setReason(r);
    setFee(String(option(r)?.fee ?? 0));
    setPick(NO_REFUND_PICK);
    setFailure(null);
  };

  const currency = preview?.currency_code ?? booking.currency_code ?? "KES";
  const chosen = reason ? option(reason) : undefined;
  const value = fee.trim() === "" ? NaN : Number(fee);
  const tooMuch = preview ? value > preview.charged : false;
  const valid = Number.isInteger(value) && value >= 0 && !tooMuch;
  const feeError =
    failure?.fieldErrors?.fee ??
    (tooMuch && preview
      ? `It can't be more than the booking's ${formatMoney(preview.charged, currency)}.`
      : value % 1
        ? NO_CENTS
        : undefined);
  const changed = chosen !== undefined && valid && value !== chosen.fee;
  const overpaid = preview && valid ? overpaidOf(preview, value) : 0;
  const refund = overpaid > 0 ? refundAmount(pick, overpaid) : null;
  const needsRefund = overpaid > 0 && refund === null;
  // A payment the client reported must be confirmed or rejected first (the server refuses too).
  const waiting = preview?.waiting_reports ?? 0;

  const submit = async () => {
    if (!reason || !valid || needsRefund) return;
    setFailure(null);
    const result = await actions.cancel(
      reason,
      value,
      note.trim() || undefined,
      overpaid > 0 ? (refund ?? undefined) : undefined
    );
    if (result) setFailure(result);
  };

  return (
    <FormModal
      open={open}
      onClose={actions.close}
      title="Cancel this booking?"
      subtitle={`${booking.booking_number ?? `#${booking.id}`} · ${clientName(booking)}`}
      submitLabel="Cancel booking"
      cancelLabel="Keep booking"
      submittingLabel="Cancelling…"
      submitting={actions.busy === "cancel"}
      tone="danger"
      error={failure && !failure.fieldErrors ? failure.message : query.isError ? "We couldn't work out the fee." : null}
      submitDisabled={!preview || waiting > 0 || !reason || !valid || needsRefund}
      onSubmit={() => void submit()}
    >
      {!preview ? (
        <div className="flex justify-center py-10">
          {query.isError ? (
            <button type="button" className="text-sm font-semibold text-primary" onClick={() => void refetch()}>
              Try again
            </button>
          ) : (
            <Spinner size="md" label="Working out the fee" />
          )}
        </div>
      ) : waiting > 0 ? (
        <div
          className="flex items-start gap-3 rounded-ui border border-warning-border bg-warning-bg p-4"
          data-cancel-waiting
        >
          <WarningCircle size={20} weight="fill" aria-hidden="true" className="mt-0.5 shrink-0 text-warning-text" />
          <div className="text-sm text-warning-text">
            <p className="font-semibold">Check the payment first</p>
            <p className="mt-0.5">
              The client reported {waiting === 1 ? "a payment" : `${waiting} payments`} of{" "}
              {formatMoney(preview.waiting_amount ?? 0, currency)} that {waiting === 1 ? "hasn't" : "haven't"} been
              checked. Confirm or reject {waiting === 1 ? "it" : "them"} on the Money card, then cancel.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-ink-primary">Why is it cancelled?</legend>
            <div role="radiogroup" className="space-y-2" data-cancel-reasons>
              {REASONS.map((r) => (
                <ChoiceCard
                  key={r.value}
                  label={r.label}
                  detail={(() => {
                    const f = option(r.value)?.fee;
                    return f === undefined ? undefined : f > 0 ? `${formatMoney(f, currency)} fee` : "Free";
                  })()}
                  selected={reason === r.value}
                  onSelect={() => choose(r.value)}
                />
              ))}
            </div>
          </fieldset>

          {reason && chosen && (
            <>
              <div className="space-y-2">
                <p className="text-sm text-ink-muted" data-cancel-rule>
                  {chosen.rule}
                </p>
                <TextField
                  label={`Cancellation fee (${currency})`}
                  required
                  inputMode="decimal"
                  type="number"
                  min={0}
                  step={1}
                  value={fee}
                  onChange={(e) => setFee(e.target.value)}
                  error={feeError}
                  hint={
                    changed ? (
                      <button
                        type="button"
                        className="font-semibold text-primary"
                        onClick={() => setFee(String(chosen.fee))}
                      >
                        Use the rule&apos;s {formatMoney(chosen.fee, currency)}
                      </button>
                    ) : (
                      "Suggested by your cancellation rules. You can change it, e.g. 0 to waive it."
                    )
                  }
                />
              </div>
              {valid && <Effects preview={preview} fee={value} refund={refund} />}
              {overpaid > 0 && (
                <RefundChoice
                  overpaid={overpaid}
                  currency={currency}
                  pick={pick}
                  onChange={setPick}
                  allLabel={value > 0 ? "Refund what's above the fee" : "Refund it all"}
                  error={failure?.fieldErrors?.refund}
                />
              )}
              <TextField
                label={changed ? "Why a different fee? (optional)" : "Note for the team (optional)"}
                placeholder={changed ? "e.g. Regular client, fee waived" : "e.g. Client's flight was cancelled"}
                value={note}
                maxLength={500}
                onChange={(e) => setNote(e.target.value)}
              />
            </>
          )}
        </div>
      )}
    </FormModal>
  );
}
