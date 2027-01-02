// src/components/companies/CompanyDetailsFields.tsx
// Who the company is: type, registration, tax and contact details.
"use client";

import PhoneField from "@/components/forms/PhoneField";
import SelectField from "@/components/forms/SelectField";
import TextAreaField from "@/components/forms/TextAreaField";
import TextField from "@/components/forms/TextField";
import type { CompanyOptions } from "@/lib/api/companies";
import type { CompanyDetails, DetailField } from "@/lib/companies/form";

interface Props {
  value: CompanyDetails;
  onChange: (value: CompanyDetails) => void;
  options: CompanyOptions | null;
  errors: Record<string, string>;
  /** Website and notes: left out of the first form to keep it short. */
  withExtras?: boolean;
}

export default function CompanyDetailsFields({ value, onChange, options, errors, withExtras }: Props) {
  const text = (field: DetailField) => ({
    value: value[field],
    error: errors[field],
    onChange: (e: { target: { value: string } }) => onChange({ ...value, [field]: e.target.value }),
  });
  const type = options?.types.find((t) => t.value === value.company_type);

  return (
    <div className="space-y-4">
      <TextField
        label="Registered name"
        required
        placeholder="e.g. Savanna Foods Limited"
        maxLength={200}
        autoComplete="off"
        hint="As written on their certificate."
        {...text("name")}
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <SelectField
          label="Company type"
          placeholder="Choose a type"
          options={options?.types ?? []}
          {...text("company_type")}
        />
        <TextField
          label="Trading name"
          placeholder="If it is different"
          maxLength={200}
          autoComplete="off"
          {...text("trading_name")}
        />
        <TextField
          label={options?.registration_label ?? "Registration number"}
          placeholder={type && !type.needs_registration_number ? "Not needed" : "e.g. PVT-ABC1234"}
          maxLength={60}
          autoComplete="off"
          {...text("registration_number")}
        />
        <TextField
          label={options?.tax_id_label ?? "Tax number"}
          placeholder="e.g. P051234567X"
          maxLength={30}
          autoComplete="off"
          {...text("tax_id")}
        />
        <PhoneField
          label="Company phone"
          value={value.phone}
          error={errors.phone}
          onChange={(phone) => onChange({ ...value, phone })}
        />
        <TextField
          label="Company email"
          type="email"
          placeholder="info@company.co.ke"
          maxLength={255}
          autoComplete="off"
          hint="Their own address, not Gmail."
          {...text("email")}
        />
      </div>
      <TextField
        label="Address"
        placeholder="Building, street, town"
        maxLength={500}
        autoComplete="off"
        {...text("address")}
      />
      {withExtras && (
        <>
          <TextField
            label="Website"
            placeholder="www.company.co.ke"
            maxLength={255}
            autoComplete="off"
            {...text("website")}
          />
          <TextAreaField label="Notes" placeholder="Only your team sees these." maxLength={2000} {...text("notes")} />
        </>
      )}
    </div>
  );
}
