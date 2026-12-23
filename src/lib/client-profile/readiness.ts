// src/lib/client-profile/readiness.ts
// "Ready to rent": what the agency needs from a client before handing over a car.
import type { ProtectionItem, ProtectionLevel } from "@/hooks/my-profile/useAccountProtection";
import { daysUntil } from "@/lib/vehicle-profile/readiness";
import { displayDate } from "@/lib/client-profile/format";
import type { Client } from "@/lib/types";

/** A licence this close to expiry needs renewing before the next long rental. */
export const LICENCE_WARNING_DAYS = 30;

function verificationItem(c: Client): ProtectionItem {
  const base = { key: "verified", fixHref: "#verification", fixLabel: "Open verification" };
  switch (c.verification_status) {
    case "verified":
      return {
        ...base,
        label: "Identity verified",
        detail: c.vetted_at ? `Checked on ${displayDate(c.vetted_at)}.` : "Checked by your team.",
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
        detail: c.rejection_notes || "Send them a new link to try again.",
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
        detail: "Send them a verification link before their first rental.",
        done: false,
      };
  }
}

function licenceItem(c: Client): ProtectionItem {
  const base = { key: "licence", fixHref: "#driving", fixLabel: "Update licence" };
  if (c.driving_arrangement === "chauffeur") {
    return {
      ...base,
      label: "Chauffeur driven",
      detail: "Your driver drives, so their licence isn't needed.",
      done: true,
    };
  }
  const own = c.driving_arrangement === "own_driver";
  const number = own ? c.driver?.dl_number : c.dl_number;
  const expiry = own ? c.driver?.dl_expiry : c.dl_expiry;
  const who = own ? "Their driver's licence" : "Driving licence";
  if (!number)
    return { ...base, label: `${who} not added`, detail: "Add the licence number and expiry date.", done: false };
  const days = daysUntil(expiry);
  if (days === null)
    return {
      ...base,
      label: `${who} expiry missing`,
      detail: "Add the expiry date so you're warned before it runs out.",
      done: false,
    };
  if (days < 0)
    return { ...base, label: `${who} expired`, detail: `It ran out on ${displayDate(expiry)}.`, done: false };
  if (days <= LICENCE_WARNING_DAYS)
    return {
      ...base,
      label: `${who} ends in ${days} day${days === 1 ? "" : "s"}`,
      detail: `Valid until ${displayDate(expiry)}.`,
      done: false,
    };
  return { ...base, label: `${who} valid`, detail: `Until ${displayDate(expiry)}.`, done: true };
}

export interface ClientReadiness {
  items: ProtectionItem[];
  score: number;
  total: number;
  level: ProtectionLevel;
  ready: boolean;
}

export function clientReadiness(c: Client): ClientReadiness {
  const selfDrive = c.driving_arrangement === "self_drive";
  const items: ProtectionItem[] = [
    verificationItem(c),
    c.id_image_front
      ? { key: "id", label: "ID photo on file", detail: "Front of their ID or passport.", done: true }
      : {
          key: "id",
          label: "No ID photo",
          detail: "Upload the front of their ID or passport.",
          done: false,
          fixHref: "#documents",
          fixLabel: "Go to documents",
        },
    licenceItem(c),
    ...(selfDrive
      ? [
          c.dl_image_front
            ? { key: "dl-photo", label: "Licence photo on file", detail: "Front of their driving licence.", done: true }
            : {
                key: "dl-photo",
                label: "No licence photo",
                detail: "Upload the front of their driving licence.",
                done: false,
                fixHref: "#documents",
                fixLabel: "Go to documents",
              },
        ]
      : []),
    c.next_of_kin_name && c.next_of_kin_phone
      ? { key: "emergency", label: "Emergency contact added", detail: `${c.next_of_kin_name}.`, done: true }
      : {
          key: "emergency",
          label: "No emergency contact",
          detail: "Add someone you can call if something happens.",
          done: false,
          fixHref: "#emergency",
          fixLabel: "Add a contact",
        },
    c.is_portal_user
      ? {
          key: "portal",
          label: "Uses the client portal",
          detail: "They can sign contracts and see invoices online.",
          done: true,
        }
      : {
          key: "portal",
          label: "Not on the portal yet",
          detail: "Invite them so they can sign and pay online.",
          done: false,
        },
  ];
  const score = items.filter((i) => i.done).length;
  const total = items.length;
  const level: ProtectionLevel = score === total ? "strong" : score >= total - 1 ? "good" : "attention";
  return { items, score, total, level, ready: true };
}
