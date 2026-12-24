// src/lib/drivers/shownStatus.ts
// The status a driver is shown with. An Available driver whose driving licence has
// expired shows as Inactive, with the reason in its tooltip. Nothing is saved:
// the record keeps "available", and the driver is Available again the moment the
// licence date is updated. (Same idea as clients: lib/clients/shownStatus.)
import { format } from "date-fns";
import { XCircle } from "@phosphor-icons/react/ssr";
import { DRIVER_STATUS, statusOf, type StatusInfo } from "@/lib/status";
import type { DriverStatus } from "@/lib/types";

export type ShownDriverStatus = DriverStatus | "inactive";

type LicenceFields = { status: string; dl_expiry?: string | null };

/** The day the licence ran out, or null while it is still good (expiring today is still good today). */
export function licenceExpiredOn(d: LicenceFields): Date | null {
  if (!d.dl_expiry) return null;
  const on = new Date(d.dl_expiry);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Number.isNaN(on.getTime()) || on >= today ? null : on;
}

/** The status used for the pill, the filter and the counts. */
export function shownDriverStatus(d: LicenceFields): ShownDriverStatus {
  return d.status === "available" && licenceExpiredOn(d) ? "inactive" : (d.status as DriverStatus);
}

export const INACTIVE: StatusInfo = { label: "Inactive", tone: "danger", icon: XCircle };

/** The pill for a driver: Inactive with the licence reason when that applies. */
export function driverStatusInfo(d: LicenceFields): StatusInfo {
  const on = d.status === "available" ? licenceExpiredOn(d) : null;
  if (!on) return statusOf(DRIVER_STATUS, d.status);
  return {
    ...INACTIVE,
    hint: `Driving licence expired on ${format(on, "d MMM yyyy")}. Available again once it's renewed.`,
  };
}
