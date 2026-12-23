// src/hooks/my-profile/useAccountProtection.ts
// The "how safe is my account" checklist and score shown on My Profile.
"use client";

const YEAR_MS = 365 * 24 * 60 * 60 * 1000;

export interface ProtectionItem {
  key: string;
  label: string;
  detail: string;
  done: boolean;
  /** Where the fix lives on the page, e.g. "#password". */
  fixHref?: string;
  fixLabel?: string;
}

export type ProtectionLevel = "strong" | "good" | "attention";

interface Inputs {
  emailVerified: boolean;
  passwordChangedAt?: string | null;
  failedThisWeek: number;
  historyLoaded: boolean;
  /** "admin": an admin looking at someone else's account (third person, admin fixes). */
  perspective?: "self" | "admin";
}

export function useAccountProtection({
  emailVerified,
  passwordChangedAt,
  failedThisWeek,
  historyLoaded,
  perspective = "self",
}: Inputs) {
  const changedRecently = passwordChangedAt ? Date.now() - new Date(passwordChangedAt).getTime() < YEAR_MS : false;
  if (perspective === "admin") {
    return summarise(adminItems(emailVerified, changedRecently, failedThisWeek), historyLoaded);
  }

  const items: ProtectionItem[] = [
    {
      key: "codes",
      label: "Sign-in codes are on",
      detail: "Every new device needs a code from your inbox, even with your password.",
      done: true,
    },
    {
      key: "email",
      label: emailVerified ? "Email confirmed" : "Email not confirmed yet",
      detail: emailVerified
        ? "Codes and password resets go to an inbox you've proven is yours."
        : "Confirm your email so codes and resets reach you.",
      done: emailVerified,
      fixHref: emailVerified ? undefined : "#details",
      fixLabel: "Check email",
    },
    {
      key: "password",
      label: changedRecently ? "Password changed this year" : "Password not changed this year",
      detail: changedRecently
        ? "A fresh password keeps old leaks useless."
        : "Change it now and then, and never reuse one from another site.",
      done: changedRecently,
      fixHref: changedRecently ? undefined : "#password",
      fixLabel: "Change password",
    },
    {
      key: "attempts",
      label:
        failedThisWeek === 0
          ? "No failed sign-ins this week"
          : `${failedThisWeek} failed sign-in${failedThisWeek === 1 ? "" : "s"} this week`,
      detail:
        failedThisWeek === 0
          ? "Nobody has tried a wrong password or code on your account."
          : "If that wasn't you, change your password. It signs out every other device.",
      done: failedThisWeek === 0,
      fixHref: failedThisWeek === 0 ? undefined : "#activity",
      fixLabel: "See activity",
    },
  ];

  return summarise(items, historyLoaded);
}

function summarise(items: ProtectionItem[], historyLoaded: boolean) {
  const score = items.filter((i) => i.done).length;
  const total = items.length;
  const level: ProtectionLevel = score === total ? "strong" : score >= total - 1 ? "good" : "attention";
  return { items, score, total, level, ready: historyLoaded };
}

/** The same four checks, worded for an admin looking at a team member. */
function adminItems(emailVerified: boolean, changedRecently: boolean, failedThisWeek: number): ProtectionItem[] {
  return [
    {
      key: "codes",
      label: "Sign-in codes are on",
      detail: "Every new device needs a code from their inbox, even with their password.",
      done: true,
    },
    {
      key: "email",
      label: emailVerified ? "Email confirmed" : "Email not confirmed yet",
      detail: emailVerified
        ? "Their codes and password resets go to an inbox they've proven is theirs."
        : "Until they confirm it, codes and resets may not reach them. Send a verification from the actions menu.",
      done: emailVerified,
    },
    {
      key: "password",
      label: changedRecently ? "Password changed this year" : "Password not changed this year",
      detail: changedRecently
        ? "A fresh password keeps old leaks useless."
        : "Ask them to change it on My Profile, or send a reset link from the actions menu.",
      done: changedRecently,
    },
    {
      key: "attempts",
      label:
        failedThisWeek === 0
          ? "No failed sign-ins this week"
          : `${failedThisWeek} failed sign-in${failedThisWeek === 1 ? "" : "s"} this week`,
      detail:
        failedThisWeek === 0
          ? "Nobody has tried a wrong password or code on their account."
          : "If that wasn't them, sign them out everywhere and send a reset link.",
      done: failedThisWeek === 0,
      fixHref: failedThisWeek === 0 ? undefined : "#activity",
      fixLabel: "See activity",
    },
  ];
}

export type AccountProtection = ReturnType<typeof useAccountProtection>;
