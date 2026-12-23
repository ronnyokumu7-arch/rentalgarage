// src/components/vehicle-profile/VehicleActionsMenu.tsx
// The "⋮" menu on a car's page: edit, mileage, garage, archive and so on.
"use client";

import { useEffect, useRef, useState } from "react";
import { Car, DotsThreeVertical } from "@phosphor-icons/react";
import type { RowAction } from "@/components/ui/CardGrid";
import type { Vehicle } from "@/lib/types";

export default function VehicleActionsMenu({ vehicle, actions }: { vehicle: Vehicle; actions: RowAction<Vehicle>[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (actions.length === 0) return null;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Car actions"
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex h-10 w-10 items-center justify-center rounded-ui border border-surface-border bg-surface text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink-primary"
      >
        <DotsThreeVertical size={20} weight="bold" aria-hidden="true" />
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-30 mt-2 w-60 overflow-hidden rounded-ui border border-surface-border bg-surface py-1 shadow-card"
        >
          {actions.map((a, i) => {
            const ActionIcon = (a.icon ?? Car) as typeof Car;
            const danger = a.variant === "danger";
            return (
              <div key={a.label}>
                {danger && i > 0 && <div className="my-1 h-px bg-surface-border" />}
                <button
                  type="button"
                  role="menuitem"
                  disabled={a.disabled}
                  onClick={() => {
                    setOpen(false);
                    a.onClick(vehicle);
                  }}
                  className={`flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm font-medium transition-colors disabled:opacity-50 ${
                    danger ? "text-danger-text hover:bg-danger-bg" : "text-ink-primary hover:bg-surface-hover"
                  }`}
                >
                  <ActionIcon size={18} aria-hidden="true" className="shrink-0" />
                  {a.label}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
