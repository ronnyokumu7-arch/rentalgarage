// src/components/forms/PhoneField.tsx
// Labelled phone box (flag + code + number), the phone sibling of TextField.
import { useId, type ReactNode } from "react";
import FieldShell, { fieldMessageId } from "@/components/forms/FieldShell";
import PhoneNumberInput, { type PhoneNumberInputProps } from "@/components/forms/PhoneNumberInput";

export interface PhoneFieldProps extends Omit<PhoneNumberInputProps, "error" | "aria-describedby"> {
  label: string;
  error?: string;
  hint?: ReactNode;
}

export default function PhoneField({ label, error, hint, id, required, ...inputProps }: PhoneFieldProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <FieldShell id={inputId} label={label} required={required} error={error} hint={hint}>
      <PhoneNumberInput
        id={inputId}
        required={required}
        error={error}
        aria-describedby={error || hint ? fieldMessageId(inputId) : undefined}
        {...inputProps}
      />
    </FieldShell>
  );
}
