// src/components/bookings/EditBookingOutcome.tsx
// Edit booking, before saving: what the change does to the price, the money and
// the contract, and the two choices it can need (which rate, how much goes back).
// The numbers come from the server, the same way the save works.
"use client";

import { ArrowUUpLeft, FileText, Receipt } from "@phosphor-icons/react";
import ChoiceCard from "@/components/booking-detail/ChoiceCard";
import EffectList, { Effect } from "@/components/booking-detail/EffectList";
import RefundChoice, { RefundOutcome, type RefundPick } from "@/components/booking-detail/RefundChoice";
import type { EditQuote } from "@/lib/api/bookingDetail";
import { dayCount } from "@/lib/booking-detail/format";
import { formatMoney } from "@/lib/fleet/constants";

interface Props {
  quote: EditQuote;
  /** What brings the other rate, e.g. "this car". */
  rateOf: string;
  useNewRate: boolean;
  onUseNewRate: (value: boolean) => void;
  pick: RefundPick;
  onPick: (pick: RefundPick) => void;
  refund: number | null;
  refundError?: string;
}

export default function EditBookingOutcome({
  quote,
  rateOf,
  useNewRate,
  onUseNewRate,
  pick,
  onPick,
  refund,
  refundError,
}: Props) {
  const money = (n: number) => formatMoney(n, quote.currency_code);
  const { delta_amount: delta, money: m, rate_choice: choice } = quote;
  const { days_before: from, days_after: to } = quote;

  return (
    <div className="space-y-5">
      {choice && (
        <fieldset>
          <legend className="mb-1 text-sm font-semibold text-ink-primary">Which price should the booking use?</legend>
          <p className="mb-2 text-sm text-ink-muted">
            The booking&apos;s rate is {money(choice.agreed_rate)}; {rateOf}&apos;s is {money(choice.new_rate)}.
          </p>
          <div role="radiogroup" className="space-y-2" data-rate-choice>
            <ChoiceCard
              label="Keep the agreed price"
              detail={money(choice.agreed_total)}
              selected={!useNewRate}
              onSelect={() => onUseNewRate(false)}
            />
            <ChoiceCard
              label={`Use ${rateOf}'s price`}
              detail={money(choice.new_total)}
              selected={useNewRate}
              onSelect={() => onUseNewRate(true)}
            />
          </div>
        </fieldset>
      )}

      <EffectList testId="edit">
        <Effect icon={Receipt}>
          {from && to && from !== to ? `${dayCount(from)} → ${dayCount(to)}. ` : ""}
          {delta === 0 ? (
            `The price stays ${money(quote.price_after)}.`
          ) : (
            <>
              <span className="font-semibold text-ink-primary">
                {money(quote.price_before)} → {money(quote.price_after)}
              </span>{" "}
              ({delta > 0 ? "+" : "−"}
              {money(Math.abs(delta))}). The invoice changes to match.
            </>
          )}
        </Effect>
        {m.overpaid > 0 ? (
          <Effect icon={ArrowUUpLeft}>
            <RefundOutcome overpaid={m.overpaid} refund={refund} currency={quote.currency_code} />
          </Effect>
        ) : (
          delta !== 0 && (
            <Effect icon={ArrowUUpLeft}>
              {m.client_owes > 0 ? (
                <>
                  <span className="font-semibold text-ink-primary">The client will owe {money(m.client_owes)}.</span>{" "}
                  {m.kept > 0 ? `${money(m.kept)} is already paid.` : "Nothing is paid yet."}
                </>
              ) : (
                "The client has nothing more to pay."
              )}
            </Effect>
          )
        )}
        {quote.contract && (
          <Effect icon={FileText}>
            {quote.contract === "resign" ? (
              <>
                <span className="font-semibold text-ink-primary">The client signs the contract again.</span> The version
                they signed is kept as it was; a new version has the changes. Same signing link.
              </>
            ) : quote.contract === "updates" ? (
              "The contract shows the changes. The client hasn't signed it yet."
            ) : (
              "The signed contract stays as it was signed."
            )}
          </Effect>
        )}
      </EffectList>

      {m.overpaid > 0 && (
        <RefundChoice
          overpaid={m.overpaid}
          currency={quote.currency_code}
          pick={pick}
          onChange={onPick}
          allLabel="Refund the difference"
          error={refundError}
        />
      )}
    </div>
  );
}
