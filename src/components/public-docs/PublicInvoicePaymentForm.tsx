// src/components/public-docs/PublicInvoicePaymentForm.tsx
// The client tells the agency they paid: steps 2 and 3 after "Pay the agency".
//   2. How much: in full (locked) or part of it (whole shillings, never more
//      than is left; the server refuses both too).
//   3. How they paid, and the proof: for M-Pesa / Airtel they paste the SMS (the code is
//      picked out) or type the code; for bank or cash a reference is optional, but
//      sending without one asks first.
"use client";

import { useMemo, useRef, useState } from "react";
import { CheckCircle, CircleNotch, Clock, PaperPlaneRight, WarningCircle } from "@phosphor-icons/react";
import ChoiceCard from "@/components/booking-detail/ChoiceCard";
import TextAreaField from "@/components/forms/TextAreaField";
import TextField from "@/components/forms/TextField";
import type { PaymentMethod, PublicInvoiceView } from "@/lib/types";
import { cleanReference, parseMpesaMessage } from "@/lib/public-docs/mpesaMessage";
import { isWholeAmount, NO_CENTS } from "@/lib/whole-money";
import PaymentStepHeading from "./PaymentStepHeading";

type Method = Extract<PaymentMethod, "mpesa" | "airtel_money" | "bank" | "manual">;

const METHOD_LABEL: Record<Method, string> = {
  mpesa: "M-Pesa",
  airtel_money: "Airtel Money",
  bank: "Bank transfer",
  manual: "Cash",
};

/** M-Pesa and Airtel send an SMS with a code: it's needed to match the money. */
const MOBILE: Method[] = ["mpesa", "airtel_money"];

interface PublicInvoicePaymentFormProps {
  invoice: PublicInvoiceView;
  isPaying: boolean;
  onRecordPayment: (amount: number, method: Method, reference: string) => void;
}

export default function PublicInvoicePaymentForm({
  invoice,
  isPaying,
  onRecordPayment,
}: PublicInvoicePaymentFormProps) {
  const cur = invoice.currency_code;
  const money = (n: number) => `${cur} ${n.toLocaleString()}`;
  const remaining = Number(invoice.remaining_balance ?? 0);
  const pending = Number(invoice.pending_amount ?? 0);
  const left = Math.max(0, remaining - pending);

  // The same channels as step 1 shows; cash always. Nothing set up: offer them all.
  const methods = useMemo<Method[]>(() => {
    const pd = invoice.payment_details;
    const mpesa = Boolean(pd?.method_type || invoice.tenant_phone);
    const airtel = Boolean(pd?.airtel_number);
    const bank = Boolean(pd?.bank_name && pd?.bank_account_number);
    if (!mpesa && !airtel && !bank) return ["mpesa", "airtel_money", "bank", "manual"];
    return [
      ...(mpesa ? (["mpesa"] as Method[]) : []),
      ...(airtel ? (["airtel_money"] as Method[]) : []),
      ...(bank ? (["bank"] as Method[]) : []),
      "manual",
    ];
  }, [invoice.payment_details, invoice.tenant_phone]);

  const [plan, setPlan] = useState<"full" | "part" | null>(null);
  const [part, setPart] = useState("");
  const [method, setMethod] = useState<Method | null>(methods.length === 1 ? methods[0] : null);
  const [proof, setProof] = useState("");
  const [askedNoReference, setAskedNoReference] = useState(false);
  const referenceBox = useRef<HTMLDivElement>(null);

  // ── Step 2: how much ───────────────────────────────────────────────────
  const partValue = part.trim() === "" ? NaN : Number(part);
  const partError =
    plan === "part" && part.trim() !== ""
      ? !(partValue > 0)
        ? "Enter an amount above 0."
        : partValue > left
          ? `That's more than the ${money(left)} left to pay.`
          : !isWholeAmount(part) && partValue !== left
            ? NO_CENTS
            : undefined
      : undefined;
  const amount = plan === "full" ? left : plan === "part" && !partError && partValue > 0 ? partValue : null;

  // ── Step 3: the proof ──────────────────────────────────────────────────
  const mobile = method !== null && MOBILE.includes(method);
  const sms = mobile ? parseMpesaMessage(proof) : null;
  const reference = mobile ? (sms?.code ?? "") : cleanReference(proof);
  const smsAmountDiffers = Boolean(sms?.amount && amount && Math.abs(sms.amount - amount) >= 1);

  const missing =
    amount === null
      ? "Choose how much you're paying."
      : method === null
        ? "Choose how you paid."
        : mobile && !reference
          ? `Paste the ${METHOD_LABEL[method]} message, or type the code.`
          : null;

  if (pending > 0) {
    return (
      <section className="mt-6 flex items-start gap-3 rounded-ui border border-surface-border bg-surface-sunken p-4 sm:p-5">
        <Clock size={22} weight="fill" aria-hidden="true" className="mt-0.5 shrink-0 text-primary" />
        <div>
          <p className="text-sm font-bold text-ink-primary">You reported {money(pending)}</p>
          <p className="mt-0.5 text-sm text-ink-muted">
            The agency will confirm it once it arrives
            {left > 0 ? `. You can report the other ${money(left)} after that.` : "."}
          </p>
        </div>
      </section>
    );
  }
  if (left <= 0) return null;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (missing || amount === null || method === null) return;
    if (!mobile && !reference && !askedNoReference) {
      setAskedNoReference(true);
      return;
    }
    onRecordPayment(amount, method, reference);
  };

  const asking = !mobile && !reference && askedNoReference;

  return (
    <form
      onSubmit={submit}
      className="mt-6 space-y-6 rounded-ui border border-surface-border bg-surface-sunken p-4 sm:p-6"
      data-public-payment-form
      noValidate
    >
      {/* ── 2. How much ── */}
      <section>
        <PaymentStepHeading step={2} title="How much are you paying?" />
        <div className="space-y-2" role="radiogroup" aria-label="How much are you paying?">
          <ChoiceCard
            label="Pay in full"
            detail={money(left)}
            selected={plan === "full"}
            onSelect={() => setPlan("full")}
          />
          <ChoiceCard label="Pay part of it" selected={plan === "part"} onSelect={() => setPlan("part")} />
        </div>
        {plan === "part" && (
          <div className="mt-3">
            <TextField
              label={`Amount you paid (${cur})`}
              required
              type="number"
              inputMode="numeric"
              min={1}
              max={left}
              step={1}
              value={part}
              onChange={(e) => setPart(e.target.value)}
              error={partError}
              hint={`Between ${money(1)} and ${money(left)}.`}
            />
          </div>
        )}
      </section>

      {/* ── 3. How you paid, and the proof ── */}
      <section>
        <PaymentStepHeading
          step={3}
          title="How did you pay?"
          hint="The agency uses this to find your payment and confirm it."
        />
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="How did you pay?">
          {methods.map((m) => (
            <ChoiceCard
              key={m}
              label={METHOD_LABEL[m]}
              selected={method === m}
              onSelect={() => {
                setMethod(m);
                setProof("");
                setAskedNoReference(false);
              }}
            />
          ))}
        </div>

        {method && mobile && (
          <div className="mt-4 space-y-3">
            <div className="rounded-ui border border-surface-border bg-surface-sunken p-3 text-xs text-ink-muted">
              <p className="mb-1 font-semibold text-ink-secondary">
                Your {METHOD_LABEL[method]} message looks like this:
              </p>
              <p className="font-mono text-ink-secondary">
                <mark className="rounded-ui bg-primary-subtle px-1 font-bold text-primary">QFG34HJ8LX</mark> Confirmed.
                Ksh5,000.00 sent to …
              </p>
              <p className="mt-1">The code at the start is what the agency needs.</p>
            </div>
            <TextAreaField
              label={`Paste the ${METHOD_LABEL[method]} message, or type the code`}
              required
              rows={3}
              maxLength={600}
              placeholder="QFG34HJ8LX Confirmed. Ksh5,000.00 sent to…"
              value={proof}
              onChange={(e) => setProof(e.target.value)}
            />
            {reference ? (
              <p className="flex items-center gap-2 text-sm font-semibold text-success-text" data-code-found>
                <CheckCircle size={18} weight="fill" aria-hidden="true" /> Code found: {reference}
              </p>
            ) : proof.trim() ? (
              <p className="flex items-center gap-2 text-sm text-warning-text">
                <WarningCircle size={18} weight="fill" aria-hidden="true" /> We couldn&apos;t find a code in that. Paste
                the whole message, or type just the code.
              </p>
            ) : null}
            {smsAmountDiffers && sms?.amount && amount && (
              <p className="flex items-center gap-2 text-sm text-warning-text">
                <WarningCircle size={18} weight="fill" aria-hidden="true" /> The message says {money(sms.amount)}, but
                you&apos;re reporting {money(amount)}. Check the amount.
              </p>
            )}
          </div>
        )}

        {method && !mobile && (
          <div className="mt-4" ref={referenceBox}>
            <TextField
              label={method === "bank" ? "Bank reference (recommended)" : "Receipt number (recommended)"}
              placeholder={method === "bank" ? "e.g. FT24358XYZ" : "e.g. the number on your receipt"}
              maxLength={100}
              value={proof}
              onChange={(e) => {
                setProof(e.target.value);
                setAskedNoReference(false);
              }}
              hint="With it, the agency finds your payment quickly."
            />
          </div>
        )}
      </section>

      {asking && (
        <div className="rounded-ui border border-warning-border bg-warning-bg p-4" role="alert" data-no-reference>
          <p className="text-sm font-semibold text-warning-text">Send without a reference?</p>
          <p className="mt-0.5 text-sm text-warning-text">
            Without one, the agency will take longer to find and confirm your payment.
          </p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={() => {
                setAskedNoReference(false);
                referenceBox.current?.querySelector("input")?.focus();
              }}
              className="rounded-ui border border-surface-border bg-surface px-4 py-2 text-sm font-semibold text-ink-primary transition-colors hover:bg-surface-hover"
            >
              Add reference
            </button>
            <button
              type="submit"
              disabled={isPaying}
              className="rounded-ui px-4 py-2 text-sm font-semibold text-warning-text underline-offset-2 hover:underline disabled:opacity-60"
            >
              Send without it
            </button>
          </div>
        </div>
      )}

      {!asking && (
        <div>
          <button
            type="submit"
            disabled={isPaying || missing !== null}
            className="inline-flex w-full items-center justify-center gap-2 rounded-ui bg-primary px-6 py-3 text-sm font-bold text-on-brand transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isPaying ? (
              <>
                <CircleNotch size={16} className="animate-spin" aria-hidden="true" /> Sending…
              </>
            ) : (
              <>
                <PaperPlaneRight size={16} weight="bold" aria-hidden="true" />
                {amount !== null ? `Report payment of ${money(amount)}` : "Report payment"}
              </>
            )}
          </button>
          {missing && <p className="mt-2 text-center text-xs text-ink-muted">{missing}</p>}
        </div>
      )}
    </form>
  );
}
