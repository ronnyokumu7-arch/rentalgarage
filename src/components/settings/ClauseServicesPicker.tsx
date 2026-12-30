"use client";
// src/components/settings/ClauseServicesPicker.tsx
// "Applies to": which services a contract clause prints for.
import { Check } from "@phosphor-icons/react/ssr";
import { CLAUSE_SERVICES, type ClauseService } from "@/lib/api/policies";

/** Every service ticked means "all services" (saved as null). */
export const ALL_SERVICES: ClauseService[] = CLAUSE_SERVICES.map((s) => s.value);

export const servicesForSave = (picked: ClauseService[]): ClauseService[] | null =>
  picked.length === ALL_SERVICES.length ? null : ALL_SERVICES.filter((s) => picked.includes(s));

export const sameServices = (a: ClauseService[], b: ClauseService[]) =>
  a.length === b.length && a.every((s) => b.includes(s));

/** "Only for: Self drive, Wedding", or null when it applies to every service. */
export function onlyForLabel(appliesTo: ClauseService[] | null | undefined): string | null {
  if (!appliesTo || appliesTo.length === 0 || appliesTo.length === ALL_SERVICES.length) return null;
  const names = CLAUSE_SERVICES.filter((s) => appliesTo.includes(s.value)).map((s) => s.label);
  return `Only for: ${names.join(", ")}`;
}

export default function ClauseServicesPicker({
  value,
  onChange,
}: {
  value: ClauseService[];
  onChange: (next: ClauseService[]) => void;
}) {
  const toggle = (service: ClauseService) =>
    onChange(value.includes(service) ? value.filter((s) => s !== service) : [...value, service]);

  return (
    <div>
      <p className="block text-2xs font-bold uppercase tracking-wider text-[var(--color-ink-subtle)] mb-1.5">
        Applies To
      </p>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {CLAUSE_SERVICES.map((s) => {
          const on = value.includes(s.value);
          return (
            <button
              key={s.value}
              type="button"
              role="checkbox"
              aria-checked={on}
              onClick={() => toggle(s.value)}
              className={`flex items-center gap-2 h-10 px-3 rounded-ui border text-xs font-semibold text-left transition-colors ${
                on
                  ? "border-[var(--color-primary)] bg-[var(--color-primary)]/5 text-[var(--color-ink)]"
                  : "border-[var(--color-surface-border)] bg-[var(--color-surface)] text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-hover)]"
              }`}
            >
              <span
                className={`w-4 h-4 shrink-0 rounded-ui border flex items-center justify-center ${
                  on
                    ? "bg-[var(--color-primary)] border-[var(--color-primary)] text-white"
                    : "border-[var(--color-surface-border)]"
                }`}
                aria-hidden="true"
              >
                {on && <Check size={11} weight="bold" />}
              </span>
              {s.label}
            </button>
          );
        })}
      </div>
      <p className="mt-1.5 text-xs text-[var(--color-ink-muted)]">
        {value.length === 0
          ? "Tick at least one service, or disable the clause instead."
          : value.length === ALL_SERVICES.length
            ? "Prints on every contract."
            : "Prints only on contracts for the ticked services."}
      </p>
    </div>
  );
}
