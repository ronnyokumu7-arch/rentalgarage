// src/lib/driver-profile/readiness.ts
// "Ready to drive": what the agency needs on file before sending a driver out.
import type { ProtectionItem, ProtectionLevel } from "@/hooks/my-profile/useAccountProtection";
import { displayDate } from "@/lib/client-profile/format";
import type { ClientReadiness } from "@/lib/client-profile/readiness";
import { daysUntil } from "@/lib/vehicle-profile/readiness";
import type { Driver } from "@/lib/types";

/** A licence this close to expiry needs renewing before the next long job. */
export const DRIVER_LICENCE_WARNING_DAYS = 30;

function verificationItem(d: Driver): ProtectionItem {
  const base = { key: "verified", fixHref: "#verification", fixLabel: "Open verification" };
  switch (d.verification_status) {
    case "verified":
      return {
        ...base,
        label: "Identity verified",
        detail: d.vetted_at ? `Checked on ${displayDate(d.vetted_at)}.` : "Checked by your team.",
        done: true,
      };
    case "under_review":
      return {
        ...base,
        label: "Waiting for your review",
        detail: "They sent their documents. Approve or reject them.",
        done: false,
        fixLabel: "Review now",
      };
    case "rejected":
      return {
        ...base,
        label: "Verification rejected",
        detail: d.rejection_notes || "Send them a new link to try again.",
        done: false,
      };
    case "sent":
      return {
        ...base,
        label: "Verification link sent",
        detail: "Waiting for them to send their documents.",
        done: false,
      };
    default:
      return {
        ...base,
        label: "Not verified yet",
        detail: "Send them a verification link before their first job.",
        done: false,
      };
  }
}

export function licenceState(d: Driver): { label: string; detail: string; done: boolean } {
  const days = daysUntil(d.dl_expiry);
  if (days === null)
    return {
      label: "Licence expiry missing",
      detail: "Add the expiry date so you're warned before it runs out.",
      done: false,
    };
  if (days < 0) return { label: "Licence expired", detail: `It ran out on ${displayDate(d.dl_expiry)}.`, done: false };
  if (days <= DRIVER_LICENCE_WARNING_DAYS)
    return {
      label: `Licence ends in ${days} day${days === 1 ? "" : "s"}`,
      detail: `Valid until ${displayDate(d.dl_expiry)}.`,
      done: false,
    };
  return { label: "Licence valid", detail: `Until ${displayDate(d.dl_expiry)}.`, done: true };
}

export function driverReadiness(d: Driver): ClientReadiness {
  const licence = licenceState(d);
  const items: ProtectionItem[] = [
    verificationItem(d),
    { key: "licence", ...licence, fixHref: licence.done ? undefined : "#licence", fixLabel: "Update licence" },
    d.dl_photo_key
      ? { key: "dl-photo", label: "Licence photo on file", detail: "Front of their driving licence.", done: true }
      : {
          key: "dl-photo",
          label: "No licence photo",
          detail: "It arrives with their verification documents.",
          done: false,
          fixHref: "#verification",
          fixLabel: "Open verification",
        },
    d.id_front_key
      ? { key: "id", label: "ID photo on file", detail: "Front of their ID.", done: true }
      : {
          key: "id",
          label: "No ID photo",
          detail: "It arrives with their verification documents.",
          done: false,
          fixHref: "#verification",
          fixLabel: "Open verification",
        },
    d.daily_fee || d.delivery_commission
      ? { key: "pay", label: "Pay set", detail: "Their fees are on file.", done: true }
      : {
          key: "pay",
          label: "No pay set",
          detail: "Add their daily fee or delivery commission.",
          done: false,
          fixHref: "#work",
          fixLabel: "Set pay",
        },
  ];
  const score = items.filter((i) => i.done).length;
  const total = items.length;
  const level: ProtectionLevel = score === total ? "strong" : score >= total - 1 ? "good" : "attention";
  return { items, score, total, level, ready: true };
}
