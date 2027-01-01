// src/components/public-docs/PaidBackList.tsx
// Money that went back to the client, on their invoice page and their booking page.
import { format } from "date-fns";
import type { PaidBackLine } from "@/lib/types";

const METHOD: Record<string, string> = {
  mpesa: "M-Pesa",
  airtel_money: "Airtel Money",
  bank: "Bank transfer",
  manual: "Cash",
  card: "Card",
  paypal: "PayPal",
};

export default function PaidBackList({ lines, currency }: { lines: PaidBackLine[] | undefined; currency: string }) {
  if (!lines?.length) return null;
  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Paid back to you</p>
      <ul className="divide-y divide-surface-border">
        {lines.map((line, i) => (
          <li key={`${line.paid_at}-${i}`} className="flex items-start justify-between gap-3 py-2">
            <div className="min-w-0">
              <p className="text-sm text-ink">
                {format(new Date(line.paid_at), "dd/MM/yyyy")} · {METHOD[line.method ?? ""] ?? "Refund"}
                {line.reference && <span className="font-mono text-ink-muted"> · {line.reference}</span>}
              </p>
              {line.reason && <p className="text-xs text-ink-muted">{line.reason}</p>}
            </div>
            <p className="shrink-0 text-sm font-semibold text-ink tabular-nums">
              − {currency} {Number(line.amount).toLocaleString()}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
