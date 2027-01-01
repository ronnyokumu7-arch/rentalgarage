// src/lib/clients/shownStatus.ts
// The status a client is shown with. An Active client whose driving licence has
// expired shows as Inactive, with the reason in its tooltip. Nothing is saved:
// the record keeps "active" (so the client can still sign in to the portal and
// upload the renewed licence), and the status returns to Active the moment the
// licence date is updated.
import { format } from "date-fns";
import { CLIENT_STATUS, statusOf, type StatusInfo } from "@/lib/status";
import type { Client, ClientStatus } from "@/lib/types";
import { invitedStatusInfo } from "@/lib/clients/invited";

type LicenceFields = Pick<Client, "status" | "driving_arrangement" | "dl_expiry"> & {
  driver?: { dl_expiry?: string | null } | null;
  is_invited?: boolean;
  invite_expires_at?: string | null;
};

/** Start of today, so a licence that expires today is still good today. */
function today(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

/**
 * Whose licence has run out, if any. Self-drive clients need their own licence;
 * clients who bring a driver need that driver's. Chauffeur clients need none.
 */
export function expiredLicence(c: LicenceFields): { whose: "client" | "driver"; on: Date } | null {
  const date =
    c.driving_arrangement === "self_drive"
      ? c.dl_expiry
      : c.driving_arrangement === "own_driver"
        ? c.driver?.dl_expiry
        : null;
  if (!date) return null;
  const on = new Date(date);
  if (Number.isNaN(on.getTime()) || on >= today()) return null;
  return { whose: c.driving_arrangement === "self_drive" ? "client" : "driver", on };
}

/** The status used for the pill, the filter and the counts. */
export function shownClientStatus(c: LicenceFields): ClientStatus {
  return c.status === "active" && expiredLicence(c) ? "inactive" : c.status;
}

/** The pill for a client: Inactive with the licence reason when that applies. */
export function clientStatusInfo(c: LicenceFields): StatusInfo {
  if (c.is_invited) return invitedStatusInfo(c);
  const lapse = c.status === "active" ? expiredLicence(c) : null;
  if (!lapse) return statusOf(CLIENT_STATUS, c.status);
  const whose = lapse.whose === "client" ? "Driving licence" : "Their driver's licence";
  return {
    ...CLIENT_STATUS.inactive,
    hint: `${whose} expired on ${format(lapse.on, "d MMM yyyy")}. Active again once it's renewed.`,
  };
}
