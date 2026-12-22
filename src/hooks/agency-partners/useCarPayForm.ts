// src/hooks/agency-partners/useCarPayForm.ts
// A car's pay terms in a dialog: per trip day or a fixed monthly amount, and for monthly
// cars the personal-use price per day (empty = monthly ÷ 30, the backend's fallback).
"use client";

import { useState } from "react";
import { parseAmount } from "@/lib/agency-partners/format";
import type { CarRateInput, RateType } from "@/lib/agency-partners/types";

interface Start {
  rate_type?: RateType | null;
  /** Prefill the personal-use price (only when the agency set its own). */
  personal_rate?: string | null;
}

export function useCarPayForm(start: Start = {}) {
  const [type, setType] = useState<RateType>(start.rate_type ?? "daily");
  const [rate, setRate] = useState("");
  const [personal, setPersonal] = useState(start.personal_rate ? String(Number(start.personal_rate)) : "");

  const amount = parseAmount(rate);
  const monthly = type === "monthly";
  const personalAmount = monthly && personal.trim() ? parseAmount(personal) : null;
  const personalError = monthly && personal.trim() && !personalAmount ? "Enter an amount, or leave it empty." : undefined;
  /** What a personal day costs when no price is set. */
  const fallback = monthly && amount ? (Math.round((Number(amount) / 30) * 100) / 100).toFixed(2) : null;

  const payload: CarRateInput | null =
    amount && !personalError
      ? { daily_rate: amount, rate_type: type, ...(personalAmount ? { personal_rate: personalAmount } : {}) }
      : null;

  return { type, setType, rate, setRate, personal, setPersonal, amount, personalAmount, personalError, fallback, payload };
}

export type CarPayForm = ReturnType<typeof useCarPayForm>;
