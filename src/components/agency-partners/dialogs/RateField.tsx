// src/components/agency-partners/dialogs/RateField.tsx
// The partner's rate: what they earn per trip day, or per month (not the client price).
import { Money } from "@phosphor-icons/react";
import TextField from "@/components/forms/TextField";
import type { RateType } from "@/lib/agency-partners/types";

interface RateFieldProps {
  value: string;
  onChange: (value: string) => void;
  type?: RateType;
  error?: string;
  autoFocus?: boolean;
}

export default function RateField({ value, onChange, type = "daily", error, autoFocus }: RateFieldProps) {
  const monthly = type === "monthly";
  return (
    <TextField
      label={monthly ? "Partner's monthly pay (KES)" : "Partner's daily rate (KES)"}
      icon={Money}
      required
      inputMode="decimal"
      autoComplete="off"
      autoFocus={autoFocus}
      placeholder={monthly ? "e.g. 45,000" : "e.g. 3,000"}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      error={error}
      hint={
        monthly
          ? "Paid every month whether the car worked or not, shared by the days of each pay month. Separate from what you charge clients, which they never see."
          : "What the partner earns for each 24-hour rental block. Separate from what you charge clients, which they never see."
      }
    />
  );
}
