// src/components/booking-detail/RefundChoice.tsx
// When a change leaves the client having paid more than the booking now costs,
// the agency decides what goes back: nothing, all of it, or a custom amount.
// Nothing is picked for them. What isn't refunded is recorded as kept, with the note.
"use client";

import ChoiceCard from "@/components/booking-detail/ChoiceCard";
import TextField from "@/components/forms/TextField";
import { formatMoney } from "@/lib/fleet/constants";

export type RefundMode = "none" | "all" | "custom";

export interface RefundPick {
  mode: RefundMode | null;
  custom: string;
}

export const NO_REFUND_PICK: RefundPick = { mode: null, custom: "" };

/** The refund chosen, or null while nothing valid is picked. */
export function refundAmount(pick: RefundPick, overpaid: number): number | null {
  if (pick.mode === "none") return 0;
  if (pick.mode === "all") return overpaid;
  if (pick.mode !== "custom" || pick.custom.trim() === "") return null;
  const value = Number(pick.custom);
  return Number.isFinite(value) && value >= 0 && value <= overpaid ? value : null;
}

export default function RefundChoice({
  overpaid,
  currency,
  pick,
  onChange,
  allLabel,
  error,
}: {
  overpaid: number;
  currency: string;
  pick: RefundPick;
  onChange: (pick: RefundPick) => void;
  /** e.g. "Refund the unused days". */
  allLabel: string;
  /** From the server, if it refused the choice. */
  error?: string;
}) {
  const money = (n: number) => formatMoney(n, currency);
  const custom = Number(pick.custom);
  const customError =
    error ??
    (pick.mode === "custom" && pick.custom.trim() !== "" && (!(custom >= 0) || custom > overpaid)
      ? `Enter 0 to ${money(overpaid)}.`
      : undefined);
  const set = (mode: RefundMode) => onChange({ ...pick, mode });

  return (
    <fieldset>
      <legend className="mb-1 text-sm font-semibold text-ink-primary">How much goes back to the client?</legend>
      <p className="mb-2 text-sm text-ink-muted">
        They&apos;ve paid {money(overpaid)} more than this booking now costs. Choose what you agreed with them.
      </p>
      <div role="radiogroup" className="space-y-2" data-refund-choice>
        <ChoiceCard
          label="No refund"
          detail="Keep it all"
          selected={pick.mode === "none"}
          onSelect={() => set("none")}
        />
        <ChoiceCard
          label={allLabel}
          detail={money(overpaid)}
          selected={pick.mode === "all"}
          onSelect={() => set("all")}
        />
        <ChoiceCard label="A different amount" selected={pick.mode === "custom"} onSelect={() => set("custom")} />
      </div>
      {pick.mode === "custom" && (
        <div className="mt-3">
          <TextField
            label={`Refund (${currency})`}
            required
            inputMode="decimal"
            type="number"
            min={0}
            max={overpaid}
            step="any"
            value={pick.custom}
            onChange={(e) => onChange({ ...pick, custom: e.target.value })}
            error={customError}
            hint={`Up to ${money(overpaid)}. The rest is kept.`}
          />
        </div>
      )}
      {error && pick.mode !== "custom" && <p className="mt-2 text-sm text-danger-text">{error}</p>}
    </fieldset>
  );
}

/** The money line in "What will happen", once the refund is chosen. */
export function RefundOutcome({
  overpaid,
  refund,
  currency,
}: {
  overpaid: number;
  refund: number | null;
  currency: string;
}) {
  const money = (n: number) => formatMoney(n, currency);
  if (refund === null) return <>Choose below how much of the {money(overpaid)} goes back to the client.</>;
  const kept = overpaid - refund;
  if (refund > 0) {
    return (
      <>
        <span className="font-semibold text-ink-primary">You&apos;ll owe the client {money(refund)}.</span> It shows
        under money to pay back until you record the refund.
        {kept > 0 ? ` ${money(kept)} is kept, no refund.` : ""}
      </>
    );
  }
  return (
    <>
      <span className="font-semibold text-ink-primary">{money(overpaid)} kept, no refund.</span> Nothing is owed back.
    </>
  );
}
