// src/lib/clients/invite-share.ts
// The message sent with a client's onboarding link (WhatsApp, SMS, email,
// the device's share menu), the same on every invite screen.
import type { ClientInvite } from "@/lib/api/clientInvites";
import { formatDay } from "@/lib/format-date";

export const inviteLink = (invite: Pick<ClientInvite, "token">) => `${window.location.origin}/invite/${invite.token}`;

export function inviteShare(invite: Pick<ClientInvite, "token" | "expires_at" | "expected_name">) {
  const first = invite.expected_name?.trim().split(/\s+/)[0];
  return {
    url: inviteLink(invite),
    text: `Hi${first ? ` ${first}` : ""}! Complete your rental onboarding here:`,
    note: `The link works once and expires on ${formatDay(invite.expires_at)}.`,
    email: { subject: "Your rental onboarding invitation" },
  };
}
