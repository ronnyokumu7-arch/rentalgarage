// src/components/agency-partners/dialogs/RateField.tsx
// The partner's daily rate: what they earn per rental day (not the client price).
import { Money } from "@phosphor-icons/react";
import TextField from "@/components/forms/TextField";

interface RateFieldProps {
  value: string;
  onChange: (value: string) => void;
  error?: string;
  autoFocus?: boolean;
}

export default function RateField({ value, onChange, error, autoFocus }: RateFieldProps) {
  return (
    <TextField
      label="Partner's daily rate (KES)"
      icon={Money}
      required
      inputMode="decimal"
      autoComplete="off"
      autoFocus={autoFocus}
      placeholder="e.g. 3,000"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      error={error}
      hint="What the partner earns for each 24-hour rental block. Separate from what you charge clients, which they never see."
    />
  );
}
