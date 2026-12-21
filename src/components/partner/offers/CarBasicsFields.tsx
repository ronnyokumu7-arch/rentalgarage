// src/components/partner/offers/CarBasicsFields.tsx
// Make, model, year, plate and mileage (and an optional note), laid out as one form block.
"use client";

import { CalendarBlank, Car, Gauge, Hash, Tag, Wrench } from "@phosphor-icons/react";
import AuthTextField from "@/components/auth/AuthTextField";
import TextAreaField from "@/components/forms/TextAreaField";
import type { useCarBasicsForm } from "@/hooks/partner/portal/useCarBasicsForm";

interface Props {
  form: ReturnType<typeof useCarBasicsForm>;
  showNote?: boolean;
  autoFocus?: boolean;
}

export default function CarBasicsFields({ form, showNote = false, autoFocus = false }: Props) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <AuthTextField
          label="Make"
          icon={Car}
          value={form.make}
          onChange={(e) => form.setMake(e.target.value)}
          maxLength={100}
          placeholder="e.g. Toyota"
          autoFocus={autoFocus}
          required
        />
        <AuthTextField
          label="Model"
          icon={Tag}
          value={form.model}
          onChange={(e) => form.setModel(e.target.value)}
          maxLength={100}
          placeholder="e.g. Axio"
          required
        />
        <AuthTextField
          label="Year"
          icon={CalendarBlank}
          inputMode="numeric"
          value={form.year}
          onChange={(e) => form.setYear(e.target.value)}
          placeholder="e.g. 2018"
          error={form.yearError}
          required
        />
        <AuthTextField
          label="Number plate"
          icon={Hash}
          value={form.plate}
          onChange={(e) => form.setPlate(e.target.value)}
          placeholder="e.g. KDA 123A"
          autoCapitalize="characters"
          required
        />
        <AuthTextField
          label="Mileage now (km)"
          icon={Gauge}
          inputMode="numeric"
          value={form.mileage}
          onChange={(e) => form.setMileage(e.target.value)}
          placeholder="e.g. 85000"
          hint="Roughly is fine. Your agency checks it when the car comes in."
        />
        <AuthTextField
          label="Next service at (km)"
          icon={Wrench}
          inputMode="numeric"
          value={form.nextService}
          onChange={(e) => form.setNextService(e.target.value)}
          placeholder="e.g. 90000"
          error={form.nextServiceError}
          hint="Optional. It's on the service tag."
        />
      </div>
      {showNote && (
        <TextAreaField
          label="Note for your agency"
          rows={2}
          maxLength={500}
          value={form.note}
          onChange={(e) => form.setNote(e.target.value)}
          placeholder="Optional, e.g. Serviced last month, new tyres"
        />
      )}
    </div>
  );
}
