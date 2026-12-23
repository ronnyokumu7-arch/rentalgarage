// src/components/public-docs/PublicDepositLine.tsx
// The booking's security deposit on the client's payment page, next to the rent.
// It's paid through its own link, held for the client, and given back when the
// car is returned (less any extra charges).
import { ArrowUpRight, Vault } from "@phosphor-icons/react/ssr";
import type { PublicInvoiceView } from "@/lib/types";

export default function PublicDepositLine({
  invoice,
  portalToken,
}: {
  invoice: PublicInvoiceView;
  portalToken?: string | null;
}) {
  const deposit = invoice.deposit;
  if (!deposit || Number(deposit.amount_due) <= 0) return null;
  const fmt = (n: number | string) => `${invoice.currency_code} ${Number(n).toLocaleString()}`;
  const left = Number(deposit.remaining_balance || 0);
  const href = deposit.token
    ? `/invoice/${deposit.token}${portalToken ? `?portal=${encodeURIComponent(portalToken)}` : ""}`
    : null;

  return (
    <section
      className="mt-6 flex flex-col gap-4 rounded-ui border border-surface-border bg-surface-sunken p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
      data-public-deposit
    >
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-primary">
          <Vault size={20} weight="bold" aria-hidden="true" />
        </span>
        <div>
          <p className="text-sm font-bold text-ink-primary">Security deposit · {fmt(deposit.amount_due)}</p>
          <p className="mt-0.5 text-xs text-ink-muted">
            {left <= 0
              ? "Paid. It's held for you and given back when you return the car, less any extra charges."
              : deposit.payment_reported
                ? "Payment reported. The agency will confirm it once it arrives."
                : "Paid on its own, next to the rent. It's held for you and given back when you return the car, less any extra charges."}
          </p>
        </div>
      </div>
      {left > 0 && !deposit.payment_reported && href && (
        <a
          href={href}
          className="inline-flex w-full items-center justify-center gap-2 rounded-ui bg-primary px-4 py-2.5 text-sm font-semibold text-on-brand transition-opacity hover:opacity-90 sm:w-auto"
        >
          Pay the deposit <ArrowUpRight size={16} weight="bold" aria-hidden="true" />
        </a>
      )}
    </section>
  );
}
