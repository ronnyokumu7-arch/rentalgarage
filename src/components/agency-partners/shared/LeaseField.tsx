// src/components/agency-partners/shared/LeaseField.tsx
// How long a contract (or a renewal) lasts: 1 to 12 months, with the end date it gives.
"use client";

import { CalendarX } from "@phosphor-icons/react";
import SelectField from "@/components/forms/SelectField";
import { formatDay } from "@/lib/agency-partners/format";
import { LEASE_MONTHS, leaseLastDay, monthsText } from "@/lib/agency-partners/lease";

interface Props {
  label?: string;
  /** "" while nothing is chosen. */
  value: string;
  onChange: (value: string) => void;
  /** The lease's first day, to show its last day. Null when it isn't known yet. */
  firstDay: string | null;
  /** Offer "no renewal" as an option (add-ons). */
  optional?: boolean;
  error?: string;
}

export default function LeaseField({
  label = "Lease period",
  value,
  onChange,
  firstDay,
  optional = false,
  error,
}: Props) {
  const months = Number(value);
  const ends = months && firstDay && /^\d{4}-\d{2}-\d{2}$/.test(firstDay) ? leaseLastDay(firstDay, months) : null;
  return (
    <SelectField
      label={label}
      icon={CalendarX}
      required={!optional}
      placeholder={optional ? undefined : "Choose a lease period"}
      options={[
        ...(optional ? [{ value: "", label: "Don't renew" }] : []),
        ...LEASE_MONTHS.map((m) => ({
          value: String(m),
          label: optional ? `Renew for ${monthsText(m)}` : monthsText(m),
        })),
      ]}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      error={error}
      hint={
        ends
          ? `Runs to ${formatDay(ends)}. Both sides are reminded 30 and 7 days before it ends.`
          : optional
            ? "Renew to keep the partnership going after its end date."
            : "Up to 12 months. Renew it later with an add-on."
      }
    />
  );
}
