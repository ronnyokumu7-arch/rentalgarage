// src/lib/client-portal/ownProfile.ts
// What a client sees about themselves: "Ready to rent" and their trip numbers.
// Only uses portal-safe fields: no documents, licence details or agency notes.
import type { ProtectionItem, ProtectionLevel } from "@/hooks/my-profile/useAccountProtection";
import type { ClientReadiness } from "@/lib/client-profile/readiness";
import type { PortalBooking, PortalClient } from "@/lib/api/clients";

const NOT_TRIPS = new Set(["cancelled", "archived", "draft"]);
const DAY_MS = 24 * 60 * 60 * 1000;

/** Days on a trip: the billed days, or the calendar days when those weren't stored. */
function tripDays(b: PortalBooking): number {
  if (b.billable_days) return b.billable_days;
  const ms = new Date(b.end_date).getTime() - new Date(b.start_date).getTime();
  return ms > 0 ? Math.ceil(ms / DAY_MS) : 0;
}

function verificationItem(c: PortalClient, agency: string): ProtectionItem {
  switch (c.verification_status) {
    case "verified":
      return { key: "verified", label: "Identity checked", detail: `${agency} has checked your ID.`, done: true };
    case "under_review":
      return {
        key: "verified",
        label: "Your documents are being checked",
        detail: `${agency} will let you know once they're done.`,
        done: false,
      };
    case "rejected":
      return {
        key: "verified",
        label: "Your documents need another look",
        detail: `Contact ${agency} to send them again.`,
        done: false,
      };
    case "sent":
      return {
        key: "verified",
        label: "Verification link waiting",
        detail: `Open the link ${agency} sent you and add your documents.`,
        done: false,
      };
    default:
      return {
        key: "verified",
        label: "Identity not checked yet",
        detail: `${agency} will send you a link to add your ID.`,
        done: false,
      };
  }
}

export function ownReadiness(c: PortalClient, agency: string): ClientReadiness {
  const items: ProtectionItem[] = [
    verificationItem(c, agency),
    c.email
      ? { key: "email", label: "Email added", detail: "You can sign in from anywhere with a code.", done: true }
      : {
          key: "email",
          label: "No email yet",
          detail: "Add one so you can sign in without your agency's link.",
          done: false,
          fixHref: "#email",
          fixLabel: "Add your email",
        },
    c.next_of_kin_name && c.next_of_kin_phone
      ? { key: "emergency", label: "Emergency contact added", detail: `${c.next_of_kin_name}.`, done: true }
      : {
          key: "emergency",
          label: "No emergency contact",
          detail: "Someone we can call if something happens on a trip.",
          done: false,
          fixHref: "#contact",
          fixLabel: "Add a contact",
        },
    c.residential_address
      ? { key: "home", label: "Home address added", detail: "Helps with deliveries and pick-ups.", done: true }
      : {
          key: "home",
          label: "No home address",
          detail: "Add it so deliveries and pick-ups go smoothly.",
          done: false,
          fixHref: "#contact",
          fixLabel: "Add your address",
        },
  ];
  const score = items.filter((i) => i.done).length;
  const total = items.length;
  const level: ProtectionLevel = score === total ? "strong" : score >= total - 1 ? "good" : "attention";
  return { items, score, total, level, ready: true };
}

export interface OwnTrips {
  completed: number;
  upcoming: number;
  daysRented: number;
  current: PortalBooking | null;
  next: PortalBooking | null;
  recent: PortalBooking[];
}

export function ownTrips(bookings: PortalBooking[], now = new Date()): OwnTrips {
  const real = bookings.filter((b) => !NOT_TRIPS.has(b.status));
  const completed = real.filter((b) => b.status === "completed");
  const current = real.find((b) => b.status === "active") ?? null;
  const upcoming = real
    .filter((b) => b.status !== "completed" && b.status !== "active" && new Date(b.start_date) >= now)
    .sort((a, b) => a.start_date.localeCompare(b.start_date));
  const recent = [...bookings].sort((a, b) => b.start_date.localeCompare(a.start_date)).slice(0, 5);
  return {
    completed: completed.length,
    upcoming: upcoming.length,
    daysRented: completed.reduce((sum, b) => sum + tripDays(b), 0),
    current,
    next: upcoming[0] ?? null,
    recent,
  };
}
