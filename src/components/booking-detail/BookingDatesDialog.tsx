// src/components/booking-detail/BookingDatesDialog.tsx
// Change dates: move the return earlier or later (and the pickup, before the trip
// starts). Before saving it shows what changes: days and price, the money, and
// the contract. The numbers come from the server, the same way the save works.
"use client";

import { useEffect, useState } from "react";
import { ArrowUUpLeft, CalendarBlank, FileText, Receipt } from "@phosphor-icons/react";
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
import { getApiErrorMessage } from "@/lib/api-error";
import { bookingDetailApi, type ChangeQuote, type DateChange, type OverviewContract } from "@/lib/api/bookingDetail";
import { dateTime, dayCount, pickupAt, returnAt } from "@/lib/booking-detail/format";
import { formatMoney } from "@/lib/fleet/constants";
import type { Booking } from "@/lib/types";

/** "2027-07-15T10:00" in the device's time, for date/time inputs. */
function toLocalInput(iso: string): string {
  const d = new Date(iso);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

const toIso = (local: string) => new Date(local).toISOString();

/** The most the client can get back after this change (the agency picks how much). */
const overpaidOf = (quote: ChangeQuote | null) =>
  quote?.money ? (quote.money.overpaid ?? quote.money.refund_owed) : 0;

function Effects({
  quote,
  contract,
  refund,
}: {
  quote: ChangeQuote;
  contract: OverviewContract | null;
  refund: number | null;
}) {
  const money = (n: number) => formatMoney(n, quote.currency_code);
  const m = quote.money;
  const overpaid = overpaidOf(quote);
  const days = (n: number | null) => (n ? dayCount(n) : "");
  const delta = quote.delta_amount;
  const version = contract?.version ?? 1;
  return (
    <EffectList testId="dates">
      <Effect icon={CalendarBlank}>
        {quote.new.billable_days !== quote.current.billable_days && quote.new.billable_days
          ? `${days(quote.current.billable_days)} → ${days(quote.new.billable_days)}. `
          : ""}
        Returns {dateTime(quote.new.scheduled_return_at)}
        {quote.kind === "reschedule" ? `, picked up ${dateTime(quote.new.pickup_at)}` : ""}.
      </Effect>
      <Effect icon={Receipt}>
        {delta === 0 ? (
          `The price stays ${money(quote.new_total)}.`
        ) : (
          <>
            <span className="font-semibold text-ink-primary">
              {money(quote.current.total)} → {money(quote.new_total)}
            </span>{" "}
            ({delta > 0 ? "+" : "−"}
            {money(Math.abs(delta))}). The invoice changes to match.
          </>
        )}
      </Effect>
      {m && (
        <Effect icon={ArrowUUpLeft}>
          {overpaid > 0 ? (
            <>
              <RefundOutcome overpaid={overpaid} refund={refund} currency={quote.currency_code} />
              {m.client_owes > 0 && (
                <>
                  {" "}
                  <span className="font-semibold text-ink-primary">
                    The client still owes {money(m.client_owes)}.
                  </span>{" "}
                  The deposit is separate: overpaid rent doesn&apos;t pay it.
                </>
              )}
            </>
          ) : m.client_owes > 0 ? (
            <>
              <span className="font-semibold text-ink-primary">The client will owe {money(m.client_owes)}.</span>{" "}
              {m.kept > 0 ? `${money(m.kept)} is already paid.` : "Nothing is paid yet."}
            </>
          ) : (
            "Nothing owed either way."
          )}
        </Effect>
      )}
      {quote.contract && (
        <Effect icon={FileText}>
          {quote.contract === "resign" ? (
            <>
              <span className="font-semibold text-ink-primary">The client signs the contract again.</span> Version{" "}
              {version} they signed is kept as it was; version {version + 1} has the new dates. Same signing link.
            </>
          ) : (
            "The contract shows the new dates. The client hasn't signed it yet."
          )}
        </Effect>
      )}
    </EffectList>
  );
}

export default function BookingDatesDialog({
  booking,
  contract,
  actions,
}: {
  booking: Booking;
  contract: OverviewContract | null;
  actions: BookingActions;
}) {
  const open = actions.dialog === "dates";
  const started = booking.status === "active";
  const canMovePickup = !started && new Date(pickupAt(booking)).getTime() > Date.now();
  const current = { pickup: toLocalInput(pickupAt(booking)), ret: toLocalInput(returnAt(booking)) };

  const [pickup, setPickup] = useState(current.pickup);
  const [returnDay, setReturnDay] = useState(current.ret.slice(0, 10));
  const [note, setNote] = useState("");
  const [pick, setPick] = useState<RefundPick>(NO_REFUND_PICK);
  const [quote, setQuote] = useState<ChangeQuote | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [failure, setFailure] = useState<FormFailure | null>(null);

  useEffect(() => {
    if (!open) return;
    setPickup(current.pickup);
    setReturnDay(current.ret.slice(0, 10));
    setNote("");
    setQuote(null);
    setProblem(null);
    setFailure(null);
    // Reset only when the window opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // The return keeps its time of day; only the date moves (whole days).
  const returnTime = current.ret.slice(11, 16);
  const change: DateChange | null = (() => {
    if (!returnDay || !pickup) return null;
    const out: DateChange = {};
    if (canMovePickup && pickup !== current.pickup) out.new_pickup_at = toIso(pickup);
    const ret = `${returnDay}T${returnTime}`;
    if (ret !== current.ret) out.new_return_at = toIso(ret);
    return out.new_pickup_at || out.new_return_at ? out : null;
  })();
  const key = change ? JSON.stringify(change) : "";

  // New dates, new amounts: the refund is chosen again.
  useEffect(() => setPick(NO_REFUND_PICK), [key, open]);

  // Ask the server what this change would do, shortly after typing stops.
  useEffect(() => {
    if (!open || !change) {
      setQuote(null);
      setProblem(null);
      return;
    }
    let live = true;
    setQuoting(true);
    const timer = setTimeout(async () => {
      try {
        const q = await bookingDetailApi.quoteChange(booking.id, change);
        if (live) {
          setQuote(q);
          setProblem(null);
        }
      } catch (error) {
        if (live) {
          setQuote(null);
          setProblem(getApiErrorMessage(error, "These dates can't be used."));
        }
      } finally {
        if (live) setQuoting(false);
      }
    }, 350);
    return () => {
      live = false;
      clearTimeout(timer);
    };
    // `key` stands for `change`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, key, booking.id]);

  const overpaid = overpaidOf(quote);
  const refund = overpaid > 0 ? refundAmount(pick, overpaid) : null;
  const needsRefund = overpaid > 0 && refund === null;

  const submit = async () => {
    if (!change || !quote || needsRefund) return;
    setFailure(null);
    const result = await actions.changeDates({
      ...change,
      note: note.trim() || undefined,
      refund: overpaid > 0 ? (refund ?? undefined) : undefined,
    });
    if (result) setFailure(result);
  };

  const minReturn = toLocalInput(new Date().toISOString()).slice(0, 10);

  return (
    <FormModal
      open={open}
      onClose={actions.close}
      title="Change dates"
      subtitle={`Now ${dateTime(pickupAt(booking))} → ${dateTime(returnAt(booking))}`}
      submitLabel="Save new dates"
      submittingLabel="Saving…"
      submitting={actions.busy === "dates"}
      error={failure && !failure.fieldErrors?.refund ? failure.message : null}
      submitDisabled={!change || !quote || quoting || needsRefund}
      onSubmit={() => void submit()}
    >
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          {canMovePickup ? (
            <TextField
              label="Pickup"
              type="datetime-local"
              value={pickup}
              onChange={(e) => setPickup(e.target.value)}
            />
          ) : (
            <TextField
              label="Pickup"
              value={dateTime(pickupAt(booking))}
              disabled
              hint={started ? "The trip has started." : "The pickup time has passed."}
            />
          )}
          <TextField
            label="Return date"
            type="date"
            min={minReturn}
            value={returnDay}
            onChange={(e) => setReturnDay(e.target.value)}
            hint={`Back at ${returnTime}. Earlier to shorten, later to extend.`}
          />
        </div>

        {!change ? (
          <p className="text-sm text-ink-muted">Pick a new return date{canMovePickup ? " or pickup" : ""}.</p>
        ) : problem ? (
          <p className="rounded-ui border border-danger-border bg-danger-bg p-3 text-sm text-danger-text" role="alert">
            {problem}
          </p>
        ) : !quote ? (
          <div className="flex justify-center py-6">
            <Spinner size="md" label="Working out the new price" />
          </div>
        ) : (
          <Effects quote={quote} contract={contract} refund={refund} />
        )}

        {quote && !problem && overpaid > 0 && (
          <RefundChoice
            overpaid={overpaid}
            currency={quote.currency_code}
            pick={pick}
            onChange={setPick}
            allLabel="Refund the unused days"
            error={failure?.fieldErrors?.refund}
          />
        )}

        <TextField
          label="Why? (optional)"
          placeholder="e.g. Client's flight moved to Monday"
          value={note}
          maxLength={500}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>
    </FormModal>
  );
}
