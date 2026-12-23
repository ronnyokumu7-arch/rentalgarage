// src/lib/partner/pay.ts
// How a partner is paid, in their words. Daily cars earn per trip day; monthly cars earn
// a fixed amount every month. Screens use these so each partner only sees what fits them.
import type { CycleStatement, RateType } from "@/lib/agency-partners/types";
import { money, plural } from "@/lib/partner/format";

/** Which kinds of pay a partner has. A partner with no cars yet reads as daily (the usual start). */
export interface PayMix {
  daily: boolean;
  monthly: boolean;
}

export function payMix(counts?: { daily_cars: number; monthly_cars: number } | null): PayMix {
  const daily = counts?.daily_cars ?? 0;
  const monthly = counts?.monthly_cars ?? 0;
  return { daily: daily > 0 || monthly === 0, monthly: monthly > 0 };
}

/** The lines a statement shows: what the partner's cars earn now, plus anything a past cycle holds. */
export function statementMix(statement: CycleStatement, mix: PayMix): PayMix {
  const trips = mix.daily || Number(statement.trip_earned) !== 0;
  const monthly = mix.monthly || Number(statement.monthly_earned) !== 0;
  return { daily: trips || !monthly, monthly };
}

export const per = (type: RateType | null | undefined) => (type === "monthly" ? "a month" : "a day");

/** "KES 2,500.00 a day" / "KES 30,000.00 a month" */
export const rateText = (rate: string | number, type: RateType | null | undefined) => `${money(rate)} ${per(type)}`;

/** The label above a car's rate. */
export const rateLabel = (type: RateType | null | undefined) =>
  type === "monthly" ? "Your monthly pay" : "You earn per day";

/** What a car's pending add-on would change, in one line. */
export const newRateText = (rate: string, type: RateType | null | undefined) =>
  `New rate ${rateText(rate, type)} once you both sign the add-on`;

/** What's being earned right now and lands once the day is over, or null when nothing is. */
export function runningText(s: CycleStatement): string | null {
  const now = Number(s.earning_now);
  if (now <= 0) return null;
  const monthly = Number(s.monthly_earning_now);
  if (monthly <= 0) {
    return `${plural(s.earning_now_days, "day")} running now, worth ${money(s.earning_now)}. Each day is added once it finishes.`;
  }
  if (monthly >= now) return `Today's monthly pay, ${money(s.earning_now)}, is added once the day ends.`;
  return `${money(s.earning_now)} on the way: today's monthly pay and trip days running now. Each is added once its day finishes.`;
}

/** What `days` of personal use cost on a monthly car, or null when they're free. */
export function personalCost(
  kind: "personal" | "service",
  days: number,
  price: string | null | undefined
): number | null {
  if (kind !== "personal" || !price || days <= 0) return null;
  return Math.round(Number(price) * days * 100) / 100;
}

/** The two ways a partner can ask to be paid when offering a car. The agency sets the amount. */
export const PAY_CHOICES: { value: RateType; label: string; hint: string }[] = [
  { value: "daily", label: "Per trip day", hint: "Earn for every day the car is out with a client." },
  { value: "monthly", label: "Fixed monthly", hint: "The same amount every month, whether the car worked or not." },
];

export const payChoiceLabel = (type: RateType | null | undefined) =>
  PAY_CHOICES.find((c) => c.value === type)?.label ?? "Not chosen";
