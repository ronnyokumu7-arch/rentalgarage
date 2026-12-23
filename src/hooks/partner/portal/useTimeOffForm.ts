// src/hooks/partner/portal/useTimeOffForm.ts
// The "ask for time off" form. Mirrors the backend rules so mistakes show before sending.
"use client";

import { useState, type FormEvent } from "react";
import { addDays, todayInNairobi } from "@/lib/partner/format";
import type { TimeOffKind, TimeOffRequest } from "@/lib/partner/types";

export const MAX_TIME_OFF_DAYS = 60;

const daysBetween = (a: string, b: string) =>
  Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000) + 1;

export function useTimeOffForm(ask: (data: Omit<TimeOffRequest, "vehicle_id">) => Promise<unknown>) {
  const [kind, setKind] = useState<TimeOffKind>("personal");
  const [startsOn, setStartsOn] = useState("");
  const [endsOn, setEndsOn] = useState("");
  const [note, setNote] = useState("");

  const today = todayInNairobi();
  const maxStart = addDays(today, 365);
  const days = startsOn && endsOn ? daysBetween(startsOn, endsOn) : 0;

  const startError =
    startsOn && startsOn < today
      ? "Choose today or a later date."
      : startsOn > maxStart
        ? "Within the next year."
        : undefined;
  const endError =
    startsOn && endsOn && endsOn < startsOn
      ? "Must be on or after the first day."
      : days > MAX_TIME_OFF_DAYS
        ? `At most ${MAX_TIME_OFF_DAYS} days at a time.`
        : undefined;
  const ready = Boolean(startsOn && endsOn && !startError && !endError);

  const changeStart = (value: string) => {
    setStartsOn(value);
    // A one-day request is the common case: fill the last day for them.
    if (value && (!endsOn || endsOn < value)) setEndsOn(value);
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    const sent = await ask({ kind, starts_on: startsOn, ends_on: endsOn, note: note.trim() || undefined })
      .then(() => true)
      .catch(() => false);
    if (sent) {
      setStartsOn("");
      setEndsOn("");
      setNote("");
    }
  };

  return {
    kind,
    setKind,
    startsOn,
    changeStart,
    endsOn,
    setEndsOn,
    note,
    setNote,
    today,
    maxStart,
    days,
    startError,
    endError,
    ready,
    onSubmit,
  };
}
