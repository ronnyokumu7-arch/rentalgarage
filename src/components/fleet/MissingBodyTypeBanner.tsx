// src/components/fleet/MissingBodyTypeBanner.tsx
// Older cars were added before body type and seats existed: ask for them until they're filled in.
import { CarSimple } from "@phosphor-icons/react/ssr";
import type { Vehicle } from "@/lib/types";

export default function MissingBodyTypeBanner({ vehicle, onAdd }: { vehicle: Vehicle; onAdd: () => void }) {
  if (vehicle.body_type && vehicle.seats) return null;
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-warning-border bg-warning-bg p-4 sm:flex-row sm:items-center">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface text-warning-text">
        <CarSimple size={20} weight="duotone" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-ink-primary">Add this car&apos;s body type and seats</p>
        <p className="text-xs text-ink-secondary">Every car needs them, e.g. Sedan · 5 seats. It takes a few seconds.</p>
      </div>
      <button
        type="button"
        onClick={onAdd}
        className="btn-primary shrink-0 rounded-xl px-4 py-2 text-sm font-semibold"
      >
        Add now
      </button>
    </div>
  );
}
