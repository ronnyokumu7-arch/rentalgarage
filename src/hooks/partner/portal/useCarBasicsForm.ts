// src/hooks/partner/portal/useCarBasicsForm.ts
// Make, model, year, plate and mileage: used to start an offer and to edit it.
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { parseSeats, typicalSeats } from "@/lib/fleet/body-types";

export interface CarBasics {
  make: string;
  model: string;
  year: number;
  plate_number: string;
  body_type?: string | null;
  seats?: number | null;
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
  const [bodyType, setBodyType] = useState(saved?.body_type ?? "");
  const [seats, setSeats] = useState(asText(saved?.seats));
  const [mileage, setMileage] = useState(asText(saved?.current_mileage));
  const [nextService, setNextService] = useState(asText(saved?.next_service_km));
  const [note, setNote] = useState(saved?.note ?? "");
  const savedKey = saved
    ? [
        saved.make,
        saved.model,
        saved.year,
        saved.plate_number,
        saved.body_type,
        saved.seats,
        saved.current_mileage,
        saved.next_service_km,
        saved.note,
      ].join("|")
    : "";

  useEffect(() => {
    if (!saved) return;
    setMake(saved.make);
    setModel(saved.model);
    setYear(asText(saved.year));
    setPlate(saved.plate_number);
    setBodyType(saved.body_type ?? "");
    setSeats(asText(saved.seats));
    setMileage(asText(saved.current_mileage));
    setNextService(asText(saved.next_service_km));
    setNote(saved.note ?? "");
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset only when the saved values change
  }, [savedKey]);

  const yearNum = Number(year);
  const yearError =
    year && (yearNum < MIN_CAR_YEAR || yearNum > maxYear()) ? `Between ${MIN_CAR_YEAR} and ${maxYear()}.` : undefined;
  const nextServiceError =
    nextService && mileage && Number(nextService) <= Number(mileage) ? "Must be above the mileage now." : undefined;
  const seatsNum = parseSeats(seats);
  const seatsError = seats && seatsNum === null ? "From 1 to 60." : undefined;
  const ready = Boolean(
    make.trim() &&
    model.trim() &&
    year &&
    !yearError &&
    !nextServiceError &&
    plate.trim().length >= 2 &&
    bodyType &&
    seatsNum
  );
  const values: CarBasics = {
    make: make.trim(),
    model: model.trim(),
    year: yearNum,
    plate_number: plate.trim().toUpperCase(),
    body_type: bodyType || null,
    seats: seatsNum,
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
    values.body_type !== (saved.body_type ?? null) ||
    values.seats !== (saved.seats ?? null) ||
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
    bodyType,
    setBodyType: (v: string) => {
      setBodyType(v);
      const usual = typicalSeats(v);
      setSeats((current) => (current.trim() || !usual ? current : String(usual)));
    },
    seats,
    setSeats: (v: string) => setSeats(digits(v).slice(0, 2)),
    seatsError,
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
