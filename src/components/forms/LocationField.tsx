// src/components/forms/LocationField.tsx
// Labelled place/address box: TextField's look, with place suggestions as you
// type (ui/LocationInput). Saves plain text.
import { useId, type ReactNode } from "react";
import { MapPin } from "@phosphor-icons/react";
import FieldShell, { fieldControlClass, fieldMessageId } from "@/components/forms/FieldShell";
import LocationInput from "@/components/ui/LocationInput";

export interface LocationFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: ReactNode;
  placeholder?: string;
  required?: boolean;
  maxLength?: number;
  autoFocus?: boolean;
  id?: string;
}

export default function LocationField({ label, error, hint, id, required, ...inputProps }: LocationFieldProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <FieldShell id={inputId} label={label} required={required} error={error} hint={hint}>
      <div className="relative">
        <MapPin
          size={18}
          weight="bold"
          aria-hidden="true"
          className="absolute left-3 top-1/2 z-10 -translate-y-1/2 text-ink-faint pointer-events-none"
        />
        <LocationInput
          id={inputId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? fieldMessageId(inputId) : undefined}
          className={`${fieldControlClass({ error, leadingIcon: true })} pr-9`}
          {...inputProps}
        />
      </div>
    </FieldShell>
  );
}
