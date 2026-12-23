// src/hooks/client-portal/useOwnContactForm.ts
// The client edits their own addresses and emergency contact. Only changed
// fields are sent; the server refuses anything else.
"use client";

import { useState } from "react";
import { useClientAuth } from "@/context/ClientAuthProvider";
import { useFormSubmission } from "@/hooks/useFormSubmission";
import { clientsApi, type PortalClient, type PortalProfileUpdate } from "@/lib/api/clients";

const FIELDS = ["residential_address", "work_address", "next_of_kin_name", "next_of_kin_phone"] as const;
type Field = (typeof FIELDS)[number];
type Values = Record<Field, string>;

const valuesOf = (c: PortalClient): Values => ({
  residential_address: c.residential_address ?? "",
  work_address: c.work_address ?? "",
  next_of_kin_name: c.next_of_kin_name ?? "",
  next_of_kin_phone: c.next_of_kin_phone ?? "",
});

export function useOwnContactForm(client: PortalClient) {
  const { updateClient } = useClientAuth();
  const submission = useFormSubmission();
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<Values>(() => valuesOf(client));

  const changed = FIELDS.filter((f) => values[f].trim() !== (client[f] ?? ""));

  const start = () => {
    setValues(valuesOf(client));
    submission.clearErrors();
    setOpen(true);
  };

  const set = (field: Field, value: string) => setValues((v) => ({ ...v, [field]: value }));

  const save = () => {
    if (!changed.length) return;
    const payload: PortalProfileUpdate = {};
    for (const f of changed) payload[f] = values[f].trim() || null;
    void submission.run(async () => {
      updateClient(await clientsApi.updateMyProfile(payload));
      setOpen(false);
    });
  };

  return { open, start, close: () => setOpen(false), values, set, canSave: changed.length > 0, save, ...submission };
}

export type OwnContactForm = ReturnType<typeof useOwnContactForm>;
