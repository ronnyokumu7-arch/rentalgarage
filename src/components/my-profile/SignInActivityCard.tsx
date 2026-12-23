// src/components/my-profile/SignInActivityCard.tsx
// Your recent sign-ins and failed attempts, grouped by day, as a timeline.
"use client";

import { useState, type ReactNode } from "react";
import { format, isToday, isYesterday } from "date-fns";
import { CheckCircle, ClockCounterClockwise, WarningCircle } from "@phosphor-icons/react";
import PortalCard from "@/components/partner/shared/PortalCard";
import type { SignInHistory } from "@/hooks/my-profile/useSignInHistory";
import type { SignInEvent } from "@/lib/types";

const TITLE: Record<SignInEvent["outcome"], string> = {
  signed_in: "Signed in",
  wrong_password: "Wrong password",
  wrong_code: "Wrong sign-in code",
};

function dayLabel(date: Date) {
  if (isToday(date)) return "Today";
  if (isYesterday(date)) return "Yesterday";
  return format(date, "EEE d MMM");
}

function groupByDay(entries: SignInEvent[]) {
  const groups: { day: string; entries: SignInEvent[] }[] = [];
  for (const entry of entries) {
    const day = dayLabel(new Date(entry.created_at));
    const last = groups[groups.length - 1];
    if (last && last.day === day) last.entries.push(entry);
    else groups.push({ day, entries: [entry] });
  }
  return groups;
}

function how(entry: SignInEvent) {
  if (entry.outcome !== "signed_in") return "Attempt refused";
  return entry.method === "remembered" ? "Remembered device" : "With an emailed code";
}

function Row({ entry, last }: { entry: SignInEvent; last: boolean }) {
  const ok = entry.outcome === "signed_in";
  const Icon = ok ? CheckCircle : WarningCircle;
  return (
    <li className="relative flex gap-4 pb-5 last:pb-0">
      {!last && <span aria-hidden="true" className="absolute bottom-0 left-[17px] top-10 w-px bg-surface-border" />}
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
          ok ? "bg-success-bg text-success-text" : "bg-danger-bg text-danger-text"
        }`}
      >
        <Icon size={18} weight="fill" aria-hidden="true" />
      </span>
      <div className="flex min-w-0 flex-1 items-start justify-between gap-3 pt-1">
        <div className="min-w-0">
          <p className={`text-sm font-semibold ${ok ? "text-ink-primary" : "text-danger-text"}`}>
            {TITLE[entry.outcome]}
          </p>
          <p className="mt-0.5 truncate text-xs text-ink-muted">
            {entry.label} · {how(entry)}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-sm font-medium tabular-nums text-ink-secondary">
            {format(new Date(entry.created_at), "HH:mm")}
          </p>
          {entry.ip && <p className="mt-0.5 text-xs tabular-nums text-ink-subtle">{entry.ip}</p>}
        </div>
      </div>
    </li>
  );
}

const FIRST_SHOWN = 6;

/** Wording, so the same card works for your own account and an admin's view of someone else's. */
export interface SignInActivityCopy {
  description: string;
  empty: string;
  /** Shown under the list; null hides it. */
  footer: ReactNode | null;
}

const OWN_ACCOUNT: SignInActivityCopy = {
  description: "Every sign-in and failed attempt on your account in the last 90 days.",
  empty: "Nothing yet. From now on, every sign-in on your account shows up here.",
  footer: (
    <>
      Don&apos;t recognise something?{" "}
      <a href="#password" className="font-semibold text-primary hover:underline">
        Change your password
      </a>
      . It signs out every other device.
    </>
  ),
};

export default function SignInActivityCard({
  history,
  copy = OWN_ACCOUNT,
}: {
  history: SignInHistory;
  copy?: SignInActivityCopy;
}) {
  const [showAll, setShowAll] = useState(false);
  const hidden = Math.max(history.entries.length - FIRST_SHOWN, 0);
  const groups = groupByDay(showAll ? history.entries : history.entries.slice(0, FIRST_SHOWN));
  return (
    <div id="activity" className="scroll-mt-24">
      <PortalCard
        icon={ClockCounterClockwise}
        title="Sign-in activity"
        description={copy.description}
        footer={
          history.entries.length > 0 && copy.footer ? (
            <p className="text-xs text-ink-muted">{copy.footer}</p>
          ) : undefined
        }
      >
        {history.loading ? (
          <ul className="space-y-4" aria-label="Loading sign-in activity">
            {[0, 1, 2].map((i) => (
              <li key={i} className="flex animate-pulse gap-4">
                <span className="h-9 w-9 rounded-full bg-surface-sunken" />
                <span className="flex-1 space-y-2 pt-1">
                  <span className="block h-3 w-1/3 rounded-ui bg-surface-sunken" />
                  <span className="block h-3 w-1/2 rounded-ui bg-surface-sunken" />
                </span>
              </li>
            ))}
          </ul>
        ) : history.failed ? (
          <p className="text-sm text-ink-subtle">
            We couldn&apos;t load this activity.{" "}
            <button
              type="button"
              onClick={() => void history.reload()}
              className="font-semibold text-primary hover:underline"
            >
              Try again
            </button>
          </p>
        ) : groups.length === 0 ? (
          <p className="text-sm text-ink-subtle">{copy.empty}</p>
        ) : (
          <div className="space-y-6">
            {groups.map((group) => (
              <section key={group.day}>
                <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-subtle">{group.day}</h3>
                <ol>
                  {group.entries.map((entry, i) => (
                    <Row key={entry.id} entry={entry} last={i === group.entries.length - 1} />
                  ))}
                </ol>
              </section>
            ))}
            {hidden > 0 && (
              <button
                type="button"
                onClick={() => setShowAll((v) => !v)}
                className="w-full rounded-ui border border-surface-border py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-surface-hover"
              >
                {showAll ? "Show less" : `Show ${hidden} more`}
              </button>
            )}
          </div>
        )}
      </PortalCard>
    </div>
  );
}
