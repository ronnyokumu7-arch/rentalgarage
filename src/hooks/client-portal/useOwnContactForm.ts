// src/hooks/client-portal/useOwnContactForm.ts
// The client edits their own addresses, emergency contact and KRA PIN. Only changed
// fields are sent; the server refuses anything else.
"use client";

import { useState } from "react";
import { useClientAuth } from "@/context/ClientAuthProvider";
import { useFormSubmission } from "@/hooks/useFormSubmission";
import { clientsApi, type PortalClient, type PortalProfileUpdate } from "@/lib/api/clients";
import { tidyTaxPin } from "@/lib/tax-pin";

const FIELDS = ["residential_address", "work_address", "next_of_kin_name", "next_of_kin_phone", "tax_pin"] as const;
type Field = (typeof FIELDS)[number];
type Values = Record<Field, string>;

const valuesOf = (c: PortalClient): Values => ({
  residential_address: c.residential_address ?? "",
  work_address: c.work_address ?? "",
  next_of_kin_name: c.next_of_kin_name ?? "",
  next_of_kin_phone: c.next_of_kin_phone ?? "",
  tax_pin: c.tax_pin ?? "",
});

/** What would be saved: the PIN without spaces in capitals, the rest trimmed. */
const clean = (field: Field, value: string) => (field === "tax_pin" ? tidyTaxPin(value) : value.trim());

export function useOwnContactForm(client: PortalClient) {
  const { updateClient } = useClientAuth();
  const submission = useFormSubmission();
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<Values>(() => valuesOf(client));

  const changed = FIELDS.filter((f) => clean(f, values[f]) !== (client[f] ?? ""));

  const start = () => {
    setValues(valuesOf(client));
    submission.clearErrors();
    setOpen(true);
  };

  const set = (field: Field, value: string) => setValues((v) => ({ ...v, [field]: value }));

  const save = () => {
    if (!changed.length) return;
    const payload: PortalProfileUpdate = {};
    for (const f of changed) payload[f] = clean(f, values[f]) || null;
    void submission.run(async () => {
      updateClient(await clientsApi.updateMyProfile(payload));
      setOpen(false);
    });
  };

  return { open, start, close: () => setOpen(false), values, set, canSave: changed.length > 0, save, ...submission };
}

export type OwnContactForm = ReturnType<typeof useOwnContactForm>;
