// src/hooks/driver-profile/useDriverEdit.ts
// The three edit windows on a driver's page: details, licence, and work & pay.
// Only changed fields are sent; the server checks phone/ID/licence clashes.
"use client";

import { useEffect, useState } from "react";
import { useFormSubmission } from "@/hooks/useFormSubmission";
import { clientsApi } from "@/lib/api/clients";
import { driverProfileApi } from "@/lib/api/driverProfile";
import type { Client, Driver, DriverUpdate } from "@/lib/types";

export type DriverSection = "details" | "licence" | "work";

const FIELDS = {
  details: ["full_name", "phone", "email", "id_number"],
  licence: ["dl_number", "dl_issued_date", "dl_expiry"],
  work: [
    "employment_type",
    "client_id",
    "pay_mode",
    "daily_fee",
    "overtime_hourly_fee",
    "night_accommodation_fee",
    "delivery_commission",
  ],
} as const;
type Field = (typeof FIELDS)[DriverSection][number];

const REQUIRED: Field[] = ["full_name", "phone", "id_number", "dl_number"];
const MONEY: Field[] = ["daily_fee", "overtime_hourly_fee", "night_accommodation_fee", "delivery_commission"];

const text = (v: unknown) => (v === null || v === undefined ? "" : String(v));
const dateOnly = (v: string | null | undefined) => (v ? v.slice(0, 10) : "");

function valuesOf(d: Driver): Record<Field, string> {
  return {
    full_name: d.full_name,
    phone: d.phone,
    email: text(d.email),
    id_number: d.id_number,
    dl_number: d.dl_number,
    dl_issued_date: dateOnly(d.dl_issued_date),
    dl_expiry: dateOnly(d.dl_expiry),
    employment_type: d.employment_type,
    client_id: text(d.client_id),
    pay_mode: d.pay_mode,
    daily_fee: text(d.daily_fee),
    overtime_hourly_fee: text(d.overtime_hourly_fee),
    night_accommodation_fee: text(d.night_accommodation_fee),
    delivery_commission: text(d.delivery_commission),
  };
}

function toPayload(field: Field, value: string): DriverUpdate {
  const v = value.trim();
  if (MONEY.includes(field)) return { [field]: v === "" ? null : Number(v) };
  if (field === "client_id") return { client_id: v === "" ? null : Number(v) };
  if (field === "email" || field === "dl_expiry" || field === "dl_issued_date") return { [field]: v || null };
  return { [field]: v } as DriverUpdate;
}

export function useDriverEdit(driver: Driver | null, onSaved: (d: Driver) => void) {
  const submission = useFormSubmission();
  const [section, setSection] = useState<DriverSection | null>(null);
  const [values, setValues] = useState<Record<Field, string> | null>(null);
  const [clients, setClients] = useState<Client[] | null>(null);

  // The client list is only needed when linking a client's own driver.
  useEffect(() => {
    if (section !== "work" || values?.employment_type !== "client" || clients) return;
    clientsApi
      .list()
      .then(setClients)
      .catch(() => setClients([]));
  }, [section, values?.employment_type, clients]);

  const open = (next: DriverSection) => {
    if (!driver) return;
    setValues(valuesOf(driver));
    submission.clearErrors();
    setSection(next);
  };

  const original = driver ? valuesOf(driver) : null;
  const fields: readonly Field[] = section ? FIELDS[section] : [];
  const changed = values && original ? fields.filter((f) => values[f].trim() !== original[f]) : [];
  const missingRequired = values ? fields.some((f) => REQUIRED.includes(f) && !values[f].trim()) : false;
  const needsClient = section === "work" && values?.employment_type === "client" && !values.client_id;

  const save = () => {
    if (!driver || !values || !changed.length || missingRequired || needsClient) return;
    const payload = changed.reduce<DriverUpdate>((acc, f) => ({ ...acc, ...toPayload(f, values[f]) }), {});
    if (section === "work" && values.employment_type !== "client") payload.client_id = null;
    void submission.run(async () => {
      onSaved(await driverProfileApi.update(driver.id, payload));
      setSection(null);
    });
  };

  return {
    section,
    open,
    close: () => setSection(null),
    values,
    set: (field: Field, value: string) => setValues((v) => (v ? { ...v, [field]: value } : v)),
    clients,
    canSave: changed.length > 0 && !missingRequired && !needsClient,
    save,
    ...submission,
  };
}

export type DriverEdit = ReturnType<typeof useDriverEdit>;
