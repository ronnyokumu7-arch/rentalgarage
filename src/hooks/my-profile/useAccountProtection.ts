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
}

export function useAccountProtection({ emailVerified, passwordChangedAt, failedThisWeek, historyLoaded }: Inputs) {
  const changedRecently = passwordChangedAt ? Date.now() - new Date(passwordChangedAt).getTime() < YEAR_MS : false;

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
      label: failedThisWeek === 0 ? "No failed sign-ins this week" : `${failedThisWeek} failed sign-in${failedThisWeek === 1 ? "" : "s"} this week`,
      detail:
        failedThisWeek === 0
          ? "Nobody has tried a wrong password or code on your account."
          : "If that wasn't you, change your password. It signs out every other device.",
      done: failedThisWeek === 0,
      fixHref: failedThisWeek === 0 ? undefined : "#activity",
      fixLabel: "See activity",
    },
  ];

  const score = items.filter((i) => i.done).length;
  const total = items.length;
  const level: ProtectionLevel = score === total ? "strong" : score >= total - 1 ? "good" : "attention";

  return { items, score, total, level, ready: historyLoaded };
}

export type AccountProtection = ReturnType<typeof useAccountProtection>;
