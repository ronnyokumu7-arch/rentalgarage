// src/components/agency-partners/transactions/SignedAmount.tsx
// "+KES 3,000.00" for money owed to the partner, "−KES 500.00" for money taken off.
import { money } from "@/lib/agency-partners/format";

export default function SignedAmount({ amount, sign, struck }: { amount: string | number; sign: 1 | -1; struck?: boolean }) {
  const tone = struck ? "text-ink-muted line-through" : sign > 0 ? "text-success-text" : "text-ink-primary";
  return (
    <p className={`shrink-0 text-sm font-bold tabular-nums ${tone}`}>
      {sign > 0 ? "+" : "−"}
      {money(amount)}
    </p>
  );
}
