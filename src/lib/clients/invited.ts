// src/lib/clients/invited.ts
// Invited clients: "Invite client" makes a row with just a name and phone. It
// shows as Invited until the person fills in their link. When the link expires
// the row shows a countdown, and the server deletes it 7 days after expiry
// (services/invited_clients.py, KEEP_AFTER_EXPIRY).
import { Clock, PaperPlaneTilt } from "@phosphor-icons/react/ssr";
import type { StatusInfo } from "@/lib/status";
import { formatDay } from "@/lib/format-date";

export const INVITE_KEEP_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

type InvitedFields = { is_invited?: boolean; invite_expires_at?: string | null };

export const isInvited = (c: InvitedFields) => !!c.is_invited;

/** Days until the server deletes an expired Invited row (null while the link still works). */
export function inviteDaysLeft(c: InvitedFields, now = Date.now()): number | null {
  if (!c.invite_expires_at) return null;
  const expires = new Date(c.invite_expires_at).getTime();
  if (Number.isNaN(expires) || expires > now) return null;
  return Math.max(0, Math.ceil((expires + INVITE_KEEP_DAYS * DAY_MS - now) / DAY_MS));
}

const inDays = (n: number) => (n <= 0 ? "today" : n === 1 ? "in 1 day" : `in ${n} days`);

/** The status for an Invited row: Invited, or the expired countdown. */
export function invitedStatusInfo(c: InvitedFields): StatusInfo {
  const left = inviteDaysLeft(c);
  if (left === null) {
    return {
      label: "Invited",
      tone: "info",
      icon: PaperPlaneTilt,
      hint: `Link sent, not filled in yet. It works until ${formatDay(c.invite_expires_at)}.`,
    };
  }
  return {
    label: `Expired · deletes ${inDays(left)}`,
    tone: "warning",
    icon: Clock,
    hint: "The link expired. Send a new link to keep this client, or it is deleted.",
  };
}
