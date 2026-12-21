// src/hooks/partner/portal/useInsuranceForm.ts
// The insurance policy form on a car's page. Starts from what is saved; sends only what changed.
"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { PortalCarUpdate } from "@/lib/partner/types";

export interface InsuranceValues {
  insurance_number: string | null;
  insurance_expiry: string | null;
}

const today = () => new Date().toISOString().slice(0, 10);

export function useInsuranceForm(car: InsuranceValues, save: (data: PortalCarUpdate) => Promise<unknown>) {
  const savedNumber = car.insurance_number ?? "";
  const savedExpiry = car.insurance_expiry ? car.insurance_expiry.slice(0, 10) : "";
  const [number, setNumber] = useState(savedNumber);
  const [expiry, setExpiry] = useState(savedExpiry);

  useEffect(() => {
    setNumber(savedNumber);
    setExpiry(savedExpiry);
  }, [savedNumber, savedExpiry]);

  const expiryError = expiry && expiry <= today() ? "Choose a date in the future." : undefined;
  const changed = number.trim() !== savedNumber || expiry !== savedExpiry;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!changed || expiryError) return;
    const data: PortalCarUpdate = {};
    if (number.trim() !== savedNumber) data.insurance_number = number.trim() || null;
    if (expiry !== savedExpiry) data.insurance_expiry = expiry || null;
    await save(data).catch(() => undefined);
  };

  return { number, setNumber, expiry, setExpiry, expiryError, changed, minDate: today(), onSubmit };
}
