// src/lib/team/memberEmail.ts
// A member invited with a link has no email until they accept: the backend
// stores a stand-in address (invite-…@pending.setup) meanwhile. Never show it,
// and never send mail to it.

const PLACEHOLDER = /@pending\.setup$/i;

/** True for the stand-in address of an invite not accepted yet. */
export function isPlaceholderEmail(email: string | null | undefined): boolean {
  return !!email && PLACEHOLDER.test(email);
}

/** The member's real email, or null while their invite is not accepted. */
export function memberEmail(email: string | null | undefined): string | null {
  return email && !isPlaceholderEmail(email) ? email : null;
}

/** What to show instead of the stand-in address. */
export const NO_EMAIL_YET = "Invite not accepted yet";
