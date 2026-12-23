// src/lib/clients/avatar.ts
// One colour rule for client avatars in every client list (desktop and mobile),
// so the colour alone tells staff where a client stands.
import { AVATAR_TONE, type StatusTone } from "@/lib/status";

export type ClientBookingState = "none" | "booked" | "on_trip";

interface AvatarInput {
  status?: string | null;
  dl_expiry?: string | null;
}

export interface ClientAvatarStatus {
  tone: StatusTone;
  /** Tooltip: what the colour means. */
  label: string;
  /** Brand-token classes for the avatar circle or tile. */
  className: string;
}

const licenceExpired = (dlExpiry?: string | null) => {
  if (!dlExpiry) return false;
  const t = new Date(dlExpiry).getTime();
  return !Number.isNaN(t) && t < Date.now();
};

/**
 * Highest priority first:
 * suspended → red · on a trip → green · has a booking → blue ·
 * not verified yet or licence expired → amber · everyone else → grey.
 */
export function clientAvatarStatus(client: AvatarInput, bookingState: ClientBookingState = "none"): ClientAvatarStatus {
  const pick = (tone: StatusTone, label: string) => ({ tone, label, className: AVATAR_TONE[tone] });
  if (client.status === "suspended") return pick("danger", "Suspended");
  if (bookingState === "on_trip") return pick("success", "On a trip now");
  if (bookingState === "booked") return pick("info", "Has an upcoming booking");
  if (client.status === "pending") return pick("warning", "Not verified yet");
  if (licenceExpired(client.dl_expiry)) return pick("warning", "Driving licence expired");
  return pick("neutral", "Active, no booking");
}
