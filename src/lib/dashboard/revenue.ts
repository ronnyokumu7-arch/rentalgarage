// src/lib/dashboard/revenue.ts
// Money collected in a period, from the payments themselves.
import type { Payment } from "@/lib/types";

type Paid = Pick<Payment, "status" | "amount" | "paid_at" | "created_at">;

const collected = (payments: Paid[], from: Date, before: Date): number =>
  payments
    .filter((p) => p.status === "completed")
    .filter((p) => {
      const t = new Date(p.paid_at || p.created_at).getTime();
      return t >= from.getTime() && t < before.getTime();
    })
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);

/** Last month up to the same day as today (all of it when last month was shorter),
 *  so a month that has just begun isn't compared with a whole one. */
export function lastMonthSoFar(payments: Paid[], now: Date): number {
  const from = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const sameDay = new Date(from.getFullYear(), from.getMonth(), now.getDate() + 1);
  return collected(payments, from, sameDay < thisMonth ? sameDay : thisMonth);
}
