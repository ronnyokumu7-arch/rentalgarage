// src/components/forms/CarBodySeatsFields.tsx
// Body type and number of seats, side by side. Picking a body type fills in its usual
// seat count while the seats box is still empty (it can be changed).
"use client";

import { Armchair, CarSimple } from "@phosphor-icons/react";
import SelectField from "@/components/forms/SelectField";
import TextField from "@/components/forms/TextField";
import { BODY_TYPE_OPTIONS, MAX_SEATS, typicalSeats } from "@/lib/fleet/body-types";

interface Props {
  bodyType: string;
  /** The seats box as typed (a string, so it can be empty while editing). */
  seats: string;
  onBodyTypeChange: (value: string) => void;
  onSeatsChange: (value: string) => void;
  bodyTypeError?: string;
  seatsError?: string;
  required?: boolean;
}

export default function CarBodySeatsFields({
  bodyType,
  seats,
  onBodyTypeChange,
  onSeatsChange,
  bodyTypeError,
  seatsError,
  required = true,
}: Props) {
  const pick = (value: string) => {
    onBodyTypeChange(value);
    const usual = typicalSeats(value);
    if (!seats.trim() && usual) onSeatsChange(String(usual));
  };

  return (
    <>
      <SelectField
        label="Body type"
        icon={CarSimple}
        options={BODY_TYPE_OPTIONS}
        placeholder="Choose the body type"
        value={bodyType}
        onChange={(e) => pick(e.target.value)}
        error={bodyTypeError}
        required={required}
      />
      <TextField
        label="Seats"
        icon={Armchair}
        type="number"
        inputMode="numeric"
        min={1}
        max={MAX_SEATS}
        step={1}
        value={seats}
        onChange={(e) => onSeatsChange(e.target.value)}
        placeholder="e.g. 5"
        hint="Including the driver."
        error={seatsError}
        required={required}
      />
    </>
  );
}
