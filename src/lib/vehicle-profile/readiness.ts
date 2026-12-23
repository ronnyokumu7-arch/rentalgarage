// src/lib/vehicle-profile/readiness.ts
// "Road-ready": what a car needs before it goes out, scored like account protection.
import { format } from "date-fns";
import type { ProtectionItem, ProtectionLevel } from "@/hooks/my-profile/useAccountProtection";
import type { Vehicle } from "@/lib/types";

const DAY_MS = 86_400_000;
/** Insurance this close to expiry needs renewing now. */
export const INSURANCE_WARNING_DAYS = 30;
/** A service this close (km) counts as due. */
export const SERVICE_DUE_KM = 500;

export function daysUntil(date: string | null | undefined): number | null {
  if (!date) return null;
  const t = new Date(date).getTime();
  return Number.isNaN(t) ? null : Math.ceil((t - Date.now()) / DAY_MS);
}

function insuranceItem(v: Vehicle): ProtectionItem {
  const days = daysUntil(v.insurance_expiry);
  const base = { key: "insurance", fixHref: "#documents", fixLabel: "Go to documents" };
  if (!v.insurance_doc) {
    return {
      ...base,
      label: "No insurance on file",
      detail: "Upload the insurance certificate before the car goes out.",
      done: false,
    };
  }
  if (days === null) {
    return {
      ...base,
      label: "Insurance expiry date missing",
      detail: "Add the expiry date so we can remind you before it runs out.",
      done: false,
      fixHref: "#details",
      fixLabel: "Add the date",
    };
  }
  const on = format(new Date(v.insurance_expiry as string), "d MMM yyyy");
  if (days < 0)
    return { ...base, label: "Insurance expired", detail: `It ran out on ${on}. Upload the renewal.`, done: false };
  if (days <= INSURANCE_WARNING_DAYS) {
    return {
      ...base,
      label: `Insurance ends in ${days} day${days === 1 ? "" : "s"}`,
      detail: `It runs out on ${on}. Renew it soon.`,
      done: false,
    };
  }
  return { ...base, label: "Insurance valid", detail: `Covered until ${on}.`, done: true };
}

function serviceItem(v: Vehicle): ProtectionItem {
  const base = { key: "service", fixHref: "#details", fixLabel: "Set next service" };
  if (v.next_service_km === null) {
    return {
      ...base,
      label: "Next service not set",
      detail: "Add the mileage of the next service so you're reminded in time.",
      done: false,
    };
  }
  const left = v.next_service_km - v.current_mileage;
  if (left <= 0)
    return {
      ...base,
      label: "Service overdue",
      detail: `It was due at ${v.next_service_km.toLocaleString()} km.`,
      done: false,
    };
  if (left <= SERVICE_DUE_KM)
    return { ...base, label: "Service due soon", detail: `${left.toLocaleString()} km to go.`, done: false };
  return {
    ...base,
    label: "Service on track",
    detail: `Next at ${v.next_service_km.toLocaleString()} km (${left.toLocaleString()} km to go).`,
    done: true,
  };
}

export interface RoadReady {
  items: ProtectionItem[];
  score: number;
  total: number;
  level: ProtectionLevel;
  ready: boolean;
}

export function roadReady(v: Vehicle, photoCount: number | null): RoadReady {
  const items: ProtectionItem[] = [
    photoCount
      ? {
          key: "photos",
          label: `${photoCount} photo${photoCount === 1 ? "" : "s"} added`,
          detail: "Your team and clients recognise the car at a glance.",
          done: true,
        }
      : {
          key: "photos",
          label: "No photos yet",
          detail: "Add a few photos so the car is easy to recognise and show off.",
          done: false,
          fixHref: "#photos",
          fixLabel: "Add photos",
        },
    insuranceItem(v),
    v.inspection_doc
      ? { key: "inspection", label: "Inspection report on file", detail: "Ready to show if anyone asks.", done: true }
      : {
          key: "inspection",
          label: "No inspection report",
          detail: "Upload the latest inspection report.",
          done: false,
          fixHref: "#documents",
          fixLabel: "Go to documents",
        },
    serviceItem(v),
    v.body_type && v.seats
      ? {
          key: "details",
          label: "Body type and seats set",
          detail: "Clients can see what kind of car it is.",
          done: true,
        }
      : {
          key: "details",
          label: "Body type or seats missing",
          detail: "Add them so the car shows up in the right searches.",
          done: false,
          fixHref: "#details",
          fixLabel: "Add details",
        },
    Number(v.daily_rate) > 0
      ? { key: "rate", label: "Daily rate set", detail: "Bookings price themselves.", done: true }
      : {
          key: "rate",
          label: "No daily rate yet",
          detail: "Set a daily rate before taking bookings.",
          done: false,
          fixHref: "#details",
          fixLabel: "Set the rate",
        },
  ];
  const score = items.filter((i) => i.done).length;
  const total = items.length;
  const level: ProtectionLevel = score === total ? "strong" : score >= total - 1 ? "good" : "attention";
  return { items, score, total, level, ready: photoCount !== null };
}
