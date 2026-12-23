// src/components/booking-detail/ChoiceCard.tsx
// One option in a pick-one list (radio card): why a booking is cancelled, how much to refund…
import type { ReactNode } from "react";

export default function ChoiceCard({
  label,
  detail,
  selected,
  onSelect,
}: {
  label: ReactNode;
  /** Shown on the right, e.g. the fee or the amount. */
  detail?: ReactNode;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={`flex w-full items-center justify-between gap-3 rounded-ui border p-4 text-left transition-colors ${
        selected
          ? "border-primary bg-primary-subtle"
          : "border-surface-border bg-surface hover:border-surface-border-strong hover:bg-surface-hover"
      }`}
    >
      <span className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
            selected ? "border-primary" : "border-surface-border-strong"
          }`}
        >
          {selected && <span className="h-2.5 w-2.5 rounded-full bg-primary" />}
        </span>
        <span className="text-sm font-semibold text-ink-primary">{label}</span>
      </span>
      {detail !== undefined && <span className="shrink-0 text-sm font-semibold text-ink-secondary">{detail}</span>}
    </button>
  );
}
