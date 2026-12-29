// src/components/fleet/new-vehicle/SetupChecklist.tsx
// What's done and what's left in the add-car form. On desktop each row jumps to its section.
"use client";

import { CheckCircle } from "@phosphor-icons/react";
import type { NewVehicleFormState } from "@/hooks/fleet/useNewVehicleForm";

interface Row {
  id: string;
  label: string;
  done: boolean;
  /** Shown when not done: "Required" or "Optional". */
  need: "Required" | "Optional";
  detail?: string;
}

export function checklistRows(form: NewVehicleFormState): Row[] {
  const { missing, formData, insuranceFile, inspectionFile, serviceFile, uploadedSlots, pendingVehicleId } = form;
  const carDone =
    pendingVehicleId !== null ||
    !(missing.make || missing.model || missing.year || missing.plate_number || missing.body_type || missing.seats);
  const docs = (
    [
      ["insurance", insuranceFile],
      ["inspection", inspectionFile],
      ["service", serviceFile],
    ] as const
  ).filter(([slot, file]) => file || uploadedSlots.includes(slot)).length;
  return [
    { id: "section-car", label: "Car details", done: carDone, need: "Required" },
    {
      id: "section-price",
      label: "Daily rate",
      done: pendingVehicleId !== null || !missing.daily_rate,
      need: "Required",
    },
    {
      id: "section-insurance",
      label: "Insurance",
      done: Boolean(formData.insurance_number && formData.insurance_expiry),
      need: "Optional",
    },
    { id: "section-documents", label: "Documents", done: docs > 0, need: "Optional", detail: `${docs} of 3` },
  ];
}

export default function SetupChecklist({ form }: { form: NewVehicleFormState }) {
  const rows = checklistRows(form);
  return (
    <ol className="space-y-1">
      {rows.map((row, i) => (
        <li key={row.id}>
          <a
            href={`#${row.id}`}
            className="flex items-center gap-3 rounded-ui px-2 py-2 transition-colors hover:bg-surface-hover"
          >
            {row.done ? (
              <CheckCircle size={22} weight="fill" className="shrink-0 text-success" aria-hidden="true" />
            ) : (
              <span className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border border-surface-border-strong text-2xs font-bold text-ink-muted">
                {i + 1}
              </span>
            )}
            <span className={`flex-1 text-sm ${row.done ? "font-medium text-ink-primary" : "text-ink-secondary"}`}>
              {row.label}
            </span>
            <span className="text-xs text-ink-subtle">{row.detail ?? (row.done ? "Done" : row.need)}</span>
          </a>
        </li>
      ))}
    </ol>
  );
}
