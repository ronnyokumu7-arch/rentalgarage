// src/hooks/partner/portal/useCarBasicsForm.ts
// Make, model, year, plate and mileage: used to start an offer and to edit it.
"use client";

import { useEffect, useState, type FormEvent } from "react";

export interface CarBasics {
  make: string;
  model: string;
  year: number;
  plate_number: string;
  current_mileage?: number | null;
  next_service_km?: number | null;
  /** For the agency (offer page only). */
  note?: string | null;
}

export const MIN_CAR_YEAR = 1980;
const maxYear = () => new Date().getFullYear() + 1;
const asText = (n: number | null | undefined) => (n === null || n === undefined ? "" : String(n));
const digits = (s: string) => s.replace(/[^\d]/g, "");

export function useCarBasicsForm(saved: CarBasics | null, onSave: (data: CarBasics) => Promise<unknown>) {
  const [make, setMake] = useState(saved?.make ?? "");
  const [model, setModel] = useState(saved?.model ?? "");
  const [year, setYear] = useState(asText(saved?.year));
  const [plate, setPlate] = useState(saved?.plate_number ?? "");
  const [mileage, setMileage] = useState(asText(saved?.current_mileage));
  const [nextService, setNextService] = useState(asText(saved?.next_service_km));
  const [note, setNote] = useState(saved?.note ?? "");
  const savedKey = saved ? [saved.make, saved.model, saved.year, saved.plate_number, saved.current_mileage, saved.next_service_km, saved.note].join("|") : "";

  useEffect(() => {
    if (!saved) return;
    setMake(saved.make);
    setModel(saved.model);
    setYear(asText(saved.year));
    setPlate(saved.plate_number);
    setMileage(asText(saved.current_mileage));
    setNextService(asText(saved.next_service_km));
    setNote(saved.note ?? "");
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset only when the saved values change
  }, [savedKey]);

  const yearNum = Number(year);
  const yearError = year && (yearNum < MIN_CAR_YEAR || yearNum > maxYear()) ? `Between ${MIN_CAR_YEAR} and ${maxYear()}.` : undefined;
  const nextServiceError =
    nextService && mileage && Number(nextService) <= Number(mileage) ? "Must be above the mileage now." : undefined;
  const ready = Boolean(make.trim() && model.trim() && year && !yearError && !nextServiceError && plate.trim().length >= 2);
  const values: CarBasics = {
    make: make.trim(),
    model: model.trim(),
    year: yearNum,
    plate_number: plate.trim().toUpperCase(),
    current_mileage: mileage ? Number(mileage) : null,
    next_service_km: nextService ? Number(nextService) : null,
    note: note.trim() || null,
  };
  const changed =
    !saved ||
    values.make !== saved.make ||
    values.model !== saved.model ||
    values.year !== saved.year ||
    values.plate_number !== saved.plate_number ||
    values.current_mileage !== (saved.current_mileage ?? null) ||
    values.next_service_km !== (saved.next_service_km ?? null) ||
    values.note !== (saved.note ?? null);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!ready || !changed) return;
    await onSave(values).catch(() => undefined);
  };

  return {
    make,
    setMake,
    model,
    setModel,
    year,
    setYear: (v: string) => setYear(digits(v).slice(0, 4)),
    plate,
    setPlate: (v: string) => setPlate(v.toUpperCase().slice(0, 20)),
    mileage,
    setMileage: (v: string) => setMileage(digits(v).slice(0, 7)),
    nextService,
    setNextService: (v: string) => setNextService(digits(v).slice(0, 7)),
    nextServiceError,
    note,
    setNote,
    yearError,
    ready,
    changed,
    onSubmit,
  };
}
