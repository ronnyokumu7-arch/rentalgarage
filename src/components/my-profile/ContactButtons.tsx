// src/components/my-profile/ContactButtons.tsx
// Call and WhatsApp buttons in a profile's header. Round icons on wider screens;
// on phones they carry the words "Call" and "Text".
"use client";

import { ChatCircle, Phone } from "@phosphor-icons/react";

/**
 * When the words show on phones:
 * - "always": the row has room on every phone (nothing else beside them).
 * - "container": only when the surrounding `@container` is at least 292px wide,
 *   enough for Call, Text and a New Booking button side by side.
 */
type WordsFit = "always" | "container";

const BASE =
  "flex h-10 w-10 shrink-0 items-center justify-center gap-1 rounded-ui border border-surface-border bg-surface text-sm font-semibold text-ink-secondary transition-colors hover:bg-surface-hover hover:text-primary";
const BUTTON: Record<WordsFit, string> = {
  always: `${BASE} max-sm:w-auto max-sm:px-2.5`,
  container: `${BASE} max-sm:@min-[292px]:w-auto max-sm:@min-[292px]:px-2`,
};
const WORD: Record<WordsFit, string> = {
  always: "sr-only max-sm:not-sr-only",
  container: "sr-only max-sm:@min-[292px]:not-sr-only",
};

export default function ContactButtons({
  digits,
  name,
  fit = "always",
}: {
  /** The phone number as digits (phoneDigits). */
  digits: string;
  name: string;
  fit?: WordsFit;
}) {
  return (
    <>
      <a href={`tel:${digits}`} aria-label={`Call ${name}`} title="Call" className={BUTTON[fit]}>
        <Phone size={18} weight="bold" aria-hidden="true" />
        <span aria-hidden="true" className={WORD[fit]}>
          Call
        </span>
      </a>
      <a
        href={`https://wa.me/${digits.replace(/^\+/, "")}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`WhatsApp ${name}`}
        title="WhatsApp"
        className={BUTTON[fit]}
      >
        <ChatCircle size={18} weight="bold" aria-hidden="true" />
        <span aria-hidden="true" className={WORD[fit]}>
          Text
        </span>
      </a>
    </>
  );
}
