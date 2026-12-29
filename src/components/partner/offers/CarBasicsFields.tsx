// src/components/partner/offers/CarBasicsFields.tsx
// Make, model, year, plate, body type, seats and mileage (and an optional note), as one form block.
"use client";

import { CalendarBlank, Car, CarSimple, Hash, Seat, Speedometer, Tag, Wrench } from "@phosphor-icons/react";
import AuthTextField from "@/components/auth/AuthTextField";
import CarMakeModelFields from "@/components/forms/CarMakeModelFields";
import SelectField from "@/components/forms/SelectField";
import { BODY_TYPE_OPTIONS } from "@/lib/fleet/body-types";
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
        <CarMakeModelFields
          make={form.make}
          model={form.model}
          onMakeChange={(make) => {
            form.setMake(make);
            form.setModel("");
          }}
          onModelChange={form.setModel}
          makeIcon={Car}
          modelIcon={Tag}
          autoFocus={autoFocus}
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
        <SelectField
          label="Body type"
          icon={CarSimple}
          options={BODY_TYPE_OPTIONS}
          placeholder="Choose the body type"
          value={form.bodyType}
          onChange={(e) => form.setBodyType(e.target.value)}
          required
        />
        <AuthTextField
          label="Seats"
          icon={Seat}
          inputMode="numeric"
          value={form.seats}
          onChange={(e) => form.setSeats(e.target.value)}
          placeholder="e.g. 5"
          hint="Including the driver."
          error={form.seatsError}
          required
        />
        <AuthTextField
          label="Mileage now (km)"
          icon={Speedometer}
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
