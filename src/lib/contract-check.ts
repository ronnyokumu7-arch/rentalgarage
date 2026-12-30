// src/lib/contract-check.ts
// Words and dates for the public agreement check page (/check/<token>).
import type { CheckVersionStatus } from "@/lib/api/contracts";

/** Plain status words, no pills. */
export const CHECK_STATUS: Record<CheckVersionStatus, { text: string; tone: string; note: string }> = {
  valid: { text: "Valid", tone: "text-success-text", note: "This is the agreement in force." },
  awaiting_signature: {
    text: "Awaiting signature",
    tone: "text-warning-text",
    note: "The renter has not signed this version yet.",
  },
  expired: { text: "Expired", tone: "text-danger-text", note: "A newer version replaced it." },
  cancelled: { text: "Cancelled", tone: "text-ink-muted", note: "The agency cancelled this agreement." },
};

/** dd/MM/yyyy in Kenya time, or a dash. */
export function checkDay(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Africa/Nairobi",
  }).format(d);
}
