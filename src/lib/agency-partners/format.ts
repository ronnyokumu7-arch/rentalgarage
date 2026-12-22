// src/lib/agency-partners/format.ts
// Labels and formatting for the agency's partner screens.
import { formatCurrency } from "@/lib/utils/currency";
import type { BadgeVariant } from "@/components/ui/Badge";
import type {
  MoneyEntry,
  PartnerAccountStatus,
  PayoutMethod,
  CarOfferStatus,
  TimeOffKind,
  TimeOffStatus,
} from "@/lib/agency-partners/types";

export const PARTNERS_PATH = "/dashboard/partners";
export const partnerPath = (id: number) => `${PARTNERS_PATH}/${id}`;

/** Money with cents, e.g. "KES 3,000.00". Amounts stay strings until display. */
export const money = (amount: string | number | null | undefined) =>
  formatCurrency(amount, "KES", { showFraction: true });

const DATE = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });
const DATE_TIME = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

/** "2026-03-02" → "2 Mar 2026". Date-only strings are read as calendar days, not UTC instants. */
export function formatDay(day: string | null | undefined): string {
  if (!day) return "—";
  const [y, m, d] = day.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return "—";
  return DATE.format(new Date(y, m - 1, d));
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "—" : DATE_TIME.format(date);
}

/** Today in the agency's calendar (Africa/Nairobi), as YYYY-MM-DD. */
export function todayInNairobi(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Nairobi" }).format(new Date());
}

export function addDays(day: string, days: number): string {
  const [y, m, d] = day.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return date.toISOString().slice(0, 10);
}

/** The first payday: same day next month, or that month's last day (31 Jan → 28 Feb). */
export function firstPayday(startsOn: string): string {
  const [y, m, d] = startsOn.split("-").map(Number);
  const lastDay = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m, Math.min(d, lastDay))).toISOString().slice(0, 10);
}

function ordinal(n: number): string {
  const rem100 = n % 100;
  if (rem100 >= 11 && rem100 <= 13) return `${n}th`;
  return `${n}${{ 1: "st", 2: "nd", 3: "rd" }[n % 10] ?? "th"}`;
}

/** "the 2nd of every month", with the short-month rule for the 29th–31st. */
export function paydayText(startsOn: string, payoutDay: number | null): string {
  const day = payoutDay ?? Number(startsOn.slice(8, 10));
  const base = `The ${ordinal(day)} of every month`;
  return day > 28 ? `${base} (or the last day of shorter months)` : base;
}

/** What the agency should know about a pending invite: still valid, expired, or never sent. */
export function inviteNotice(expiresAt: string | null, now: Date = new Date()): { expired: boolean; text: string } {
  const expires = expiresAt ? new Date(expiresAt) : null;
  if (!expires || Number.isNaN(expires.getTime())) {
    return { expired: true, text: "No invite link is active. Use Re-send invite in the menu so they can set up their account." };
  }
  if (expires <= now) {
    return {
      expired: true,
      text: `The invite expired on ${formatDateTime(expiresAt)}. Use Re-send invite in the menu so they can set up their account.`,
    };
  }
  return { expired: false, text: `Invite sent. It expires on ${formatDateTime(expiresAt)}. Re-send it from the menu if needed.` };
}

export const ACCOUNT_STATUS: Record<PartnerAccountStatus, { label: string; variant: BadgeVariant; hint: string }> = {
  invited: { label: "Invited", variant: "warning", hint: "Hasn't set up their account yet" },
  active: { label: "Active", variant: "success", hint: "Can sign in to the partner portal" },
  suspended: { label: "Suspended", variant: "danger", hint: "Can't sign in until reactivated" },
  inactive: { label: "No access", variant: "neutral", hint: "Needs a new sign-in link" },
};

export const PAYOUT_METHODS: { value: PayoutMethod; label: string; needsReference: boolean }[] = [
  { value: "mpesa", label: "M-Pesa", needsReference: true },
  { value: "bank", label: "Bank transfer", needsReference: true },
  { value: "cash", label: "Cash", needsReference: false },
  { value: "other", label: "Other", needsReference: false },
];

export const payoutMethodLabel = (method: PayoutMethod | null) =>
  PAYOUT_METHODS.find((m) => m.value === method)?.label ?? "";

/** How a ledger row reads, e.g. "Payout · M-Pesa QX12AB" or "Reversal of #12". */
export function entryTitle(entry: MoneyEntry): string {
  if (entry.reverses_entry_id) return `Reversal of #${entry.reverses_entry_id}`;
  if (entry.entry_type === "earning") return entry.day_index ? `Trip day ${entry.day_index}` : "Earning";
  if (entry.entry_type === "deduction") return "Deduction";
  const method = payoutMethodLabel(entry.payout_method);
  return ["Payout", [method, entry.payout_reference].filter(Boolean).join(" ")].filter(Boolean).join(" · ");
}

/** Positive for money owed to the partner, negative for money taken off. */
export function entrySign(entry: MoneyEntry): 1 | -1 {
  const credit = entry.entry_type === "earning";
  const sign = credit ? 1 : -1;
  return (entry.reverses_entry_id ? -sign : sign) as 1 | -1;
}

/** Amount input → backend decimal string ("3,000" → "3000"); null when not a positive amount. */
export function parseAmount(raw: string): string | null {
  const cleaned = raw.replace(/[,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  return Number(cleaned) > 0 ? cleaned : null;
}

/** "2 Mar 2026", or "2 Mar 2026 – 5 Mar 2026" for several days. */
export function dayRange(startsOn: string, endsOn: string): string {
  return startsOn === endsOn ? formatDay(startsOn) : `${formatDay(startsOn)} – ${formatDay(endsOn)}`;
}

export const TIME_OFF_KIND: Record<TimeOffKind, string> = {
  personal: "Personal use",
  service: "Service",
};

/** Wording for the agency. The partner portal has its own (lib/partner/format). */
export const TIME_OFF_STATUS: Record<TimeOffStatus, { label: string; variant: BadgeVariant }> = {
  pending: { label: "Needs your answer", variant: "warning" },
  approved: { label: "Approved", variant: "success" },
  declined: { label: "Declined", variant: "neutral" },
  cancelled: { label: "Cancelled", variant: "neutral" },
};

/** Agency wording for cars a partner offers. */
export const CAR_OFFER_STATUS: Record<CarOfferStatus, { label: string; variant: BadgeVariant }> = {
  draft: { label: "Draft", variant: "neutral" },
  submitted: { label: "To review", variant: "warning" },
  changes_requested: { label: "Waiting for partner", variant: "info" },
  approved: { label: "Accepted", variant: "success" },
  declined: { label: "Declined", variant: "neutral" },
  withdrawn: { label: "Withdrawn", variant: "neutral" },
};

/** "KES 2,500.00 a day" / "KES 30,000.00 a month": a partner's rate with its pay type. */
export const rateText = (rate: string | number, type: "daily" | "monthly" | null | undefined) =>
  `${money(rate)} ${type === "monthly" ? "a month" : "a day"}`;
