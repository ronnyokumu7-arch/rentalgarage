// src/components/fleet/new-vehicle/NewVehicleSections.tsx
// The add-car form's sections. The desktop page shows them all on one page; the phone
// sheet shows one step at a time. Both read and write the same useNewVehicleForm state.
"use client";

import type { ReactNode } from "react";
import {
  CalendarBlank,
  CheckCircle,
  ClipboardText,
  FileText,
  Hash,
  Info,
  Speedometer,
  Wrench,
} from "@phosphor-icons/react";
import CarBodySeatsFields from "@/components/forms/CarBodySeatsFields";
import CarMakeModelFields from "@/components/forms/CarMakeModelFields";
import SelectField from "@/components/forms/SelectField";
import TextAreaField from "@/components/forms/TextAreaField";
import TextField from "@/components/forms/TextField";
import CarInsuranceFields from "@/components/fleet/CarInsuranceFields";
import DocumentSlot from "@/components/fleet/new-vehicle/DocumentSlot";
import { YEARS, type NewVehicleFormState } from "@/hooks/fleet/useNewVehicleForm";

const YEAR_OPTIONS = YEARS.map((y) => ({ value: String(y), label: String(y) }));

type FormProps = { form: NewVehicleFormState };

/** A section's numbered heading. `step` is hidden on phones, where the sheet shows progress. */
export function SectionHeading({ step, title, description }: { step?: number; title: string; description?: string }) {
  return (
    <div className="mb-5 flex items-start gap-3">
      {step !== undefined && (
        <span className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-xs font-bold text-primary md:flex">
          {step}
        </span>
      )}
      <div className="min-w-0">
        <h2 className="text-base font-bold text-ink-primary md:text-lg">{title}</h2>
        {description && <p className="mt-0.5 text-sm text-ink-muted">{description}</p>}
      </div>
    </div>
  );
}

/** The card each section sits in on desktop; on phones the sheet is the card. */
export function SectionCardShell({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <section
      id={id}
      className="scroll-mt-24 md:rounded-ui md:border md:border-surface-border md:bg-surface md:p-6 md:shadow-[var(--shadow-card)]"
    >
      {children}
    </section>
  );
}

export function CarFields({ form }: FormProps) {
  const { formData, updateField, problems } = form;
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <CarMakeModelFields
        make={formData.make}
        model={formData.model}
        onMakeChange={(make) => updateField("make", make)}
        onModelChange={(model) => updateField("model", model)}
        makeError={problems.make}
        modelError={problems.model}
      />
      <SelectField
        label="Year"
        icon={CalendarBlank}
        placeholder="Choose the year"
        options={YEAR_OPTIONS}
        value={formData.year}
        onChange={(e) => updateField("year", e.target.value)}
        error={problems.year}
        required
      />
      <TextField
        label="Number plate"
        icon={Hash}
        placeholder="KDA 123A"
        autoCapitalize="characters"
        value={formData.plate_number}
        onChange={(e) => updateField("plate_number", e.target.value.toUpperCase())}
        error={problems.plate_number}
        required
      />
      <CarBodySeatsFields
        bodyType={formData.body_type}
        seats={formData.seats}
        onBodyTypeChange={(v) => updateField("body_type", v)}
        onSeatsChange={(v) => updateField("seats", v)}
        bodyTypeError={problems.body_type}
        seatsError={problems.seats}
      />
      <div className="sm:col-span-2 xl:col-span-3">
        <TextField
          label="VIN"
          placeholder="17-character vehicle identification number (optional)"
          autoCapitalize="characters"
          maxLength={50}
          value={formData.vin}
          onChange={(e) => updateField("vin", e.target.value.toUpperCase())}
        />
      </div>
    </div>
  );
}

export function PriceFields({ form }: FormProps) {
  const { formData, updateField, problems } = form;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextField
          label="Daily rate (KES)"
          type="number"
          inputMode="decimal"
          min={0}
          step={1}
          placeholder="e.g. 3500"
          value={formData.daily_rate}
          onChange={(e) => updateField("daily_rate", e.target.value)}
          error={problems.daily_rate}
          hint="What a client pays for one day."
          required
        />
        <TextField
          label="Deposit (KES)"
          type="number"
          inputMode="decimal"
          min={0}
          step={1}
          placeholder="0 = no deposit"
          value={formData.deposit_amount}
          onChange={(e) => updateField("deposit_amount", e.target.value)}
          error={problems.deposit_amount}
          hint="Held on each booking and given back at return, less any extra charges."
        />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextField
          label="Current mileage (km)"
          icon={Speedometer}
          type="number"
          inputMode="numeric"
          min={0}
          placeholder="e.g. 84000"
          value={formData.current_mileage}
          onChange={(e) => updateField("current_mileage", e.target.value)}
        />
        <TextField
          label="Next service at (km)"
          icon={Wrench}
          type="number"
          inputMode="numeric"
          min={0}
          placeholder="e.g. 90000"
          value={formData.next_service_km}
          onChange={(e) => updateField("next_service_km", e.target.value)}
        />
      </div>
    </div>
  );
}

export function InsuranceFields({ form }: FormProps) {
  const { formData, updateField, insurance, setInsurance, triedSave } = form;
  const ready = Boolean(formData.insurance_number && formData.insurance_expiry);
  return (
    <div className="space-y-4">
      <div
        className={`flex items-start gap-2.5 rounded-ui border px-3 py-2.5 text-sm ${
          ready
            ? "border-success-border bg-success-bg text-success-text"
            : "border-info-border bg-info-bg text-info-text"
        }`}
      >
        {ready ? (
          <CheckCircle size={18} weight="fill" className="mt-px shrink-0" aria-hidden="true" />
        ) : (
          <Info size={18} weight="fill" className="mt-px shrink-0" aria-hidden="true" />
        )}
        <span>
          {ready
            ? "Insured: the car can be activated as soon as it's added."
            : "Add the policy number and expiry so the car can be activated straight away. You can also add them later."}
        </span>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextField
          label="Policy number"
          placeholder="e.g. POL-12345678"
          maxLength={100}
          value={formData.insurance_number}
          onChange={(e) => updateField("insurance_number", e.target.value)}
        />
        <TextField
          label="Expiry date"
          type="date"
          value={formData.insurance_expiry}
          onChange={(e) => updateField("insurance_expiry", e.target.value)}
        />
      </div>
      <CarInsuranceFields value={insurance} onChange={setInsurance} showErrors={triedSave} />
    </div>
  );
}

export function DocumentFields({ form }: FormProps) {
  const done = (slot: string) => form.uploadedSlots.includes(slot);
  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 xl:grid-cols-3">
      <DocumentSlot
        title="Insurance certificate"
        description="Photo or PDF"
        icon={FileText}
        file={form.insuranceFile}
        onChange={form.setInsuranceFile}
        uploaded={done("insurance")}
      />
      <DocumentSlot
        title="Inspection report"
        description="Photo or PDF"
        icon={ClipboardText}
        file={form.inspectionFile}
        onChange={form.setInspectionFile}
        uploaded={done("inspection")}
      />
      <DocumentSlot
        title="Service record"
        description="Photo or PDF"
        icon={Wrench}
        file={form.serviceFile}
        onChange={form.setServiceFile}
        uploaded={done("service")}
        optional
      />
    </div>
  );
}

export function ExtraFields({ form }: FormProps) {
  const { formData, updateField } = form;
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <TextAreaField
        label="Features & equipment"
        rows={3}
        placeholder="Spare wheel, car jack, first aid kit, reflective vest"
        value={formData.features || ""}
        onChange={(e) => updateField("features", e.target.value)}
        hint="Separate with commas. They appear on the client's handover checklist."
      />
      <TextAreaField
        label="Internal notes"
        rows={3}
        placeholder="Anything your team should know about this car"
        value={formData.notes}
        onChange={(e) => updateField("notes", e.target.value)}
        hint="Only your team sees these."
      />
    </div>
  );
}

/** Says the form is kept in this tab, or that the car is saved and only documents are left. */
export function DraftNotice({ form }: FormProps) {
  const { draftReady, pendingVehicleId, formData, draftStorageAvailable, clearDraft } = form;
  if (!draftReady || !(pendingVehicleId || formData.make || formData.plate_number || formData.daily_rate)) return null;
  return (
    <div className="flex items-start justify-between gap-3 rounded-ui bg-surface-sunken px-3 py-2.5 text-xs text-ink-muted">
      <span>
        {pendingVehicleId
          ? `Car #${pendingVehicleId} is saved. Choose any documents that still need uploading, then finish.`
          : draftStorageAvailable
            ? "Your progress is kept in this tab for 24 hours. Files need choosing again if you leave."
            : "Your browser can't keep a draft. Stay on this page until you finish."}
      </span>
      {!pendingVehicleId && (
        <button type="button" onClick={clearDraft} className="shrink-0 font-semibold text-danger hover:underline">
          Start over
        </button>
      )}
    </div>
  );
}
