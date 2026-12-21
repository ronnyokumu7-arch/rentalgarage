// src/hooks/partner/portal/useNextServiceForm.ts
// The next service mileage on the partner's own car. It must be above the mileage now.
"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { PortalCarUpdate } from "@/lib/partner/types";

const MAX_INTERVAL_KM = 100_000;

export function useNextServiceForm(
  saved: number | null,
  currentKm: number,
  save: (data: PortalCarUpdate) => Promise<unknown>,
) {
  const savedText = saved === null ? "" : String(saved);
  const [value, setValue] = useState(savedText);
  useEffect(() => setValue(savedText), [savedText]);

  const next = value ? Number(value) : null;
  const error =
    next === null
      ? undefined
      : next <= currentKm
        ? "Must be above the mileage now."
        : next - currentKm > MAX_INTERVAL_KM
          ? "That's very far ahead. Check the service tag."
          : undefined;
  const changed = value !== savedText;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!changed || error) return;
    await save({ next_service_km: next }).catch(() => undefined);
  };

  return { value, setValue: (v: string) => setValue(v.replace(/[^\d]/g, "").slice(0, 7)), error, changed, onSubmit };
}
