// src/components/my-profile/StatTile.tsx
// One number at a glance on a profile page (billed, trips, days rented...).
import type { Icon } from "@phosphor-icons/react";

interface Props {
  icon: Icon;
  label: string;
  value: string;
  hint: string;
  /** Turns the tile amber, e.g. money that is overdue. */
  alert?: boolean;
}

export default function StatTile({ icon: TileIcon, label, value, hint, alert }: Props) {
  return (
    <div
      className={`min-w-0 rounded-ui border bg-surface p-4 shadow-card sm:p-5 ${alert ? "border-warning-border" : "border-surface-border"}`}
    >
      <div className="flex items-center gap-2 text-ink-muted">
        <span
          className={`flex h-8 w-8 items-center justify-center rounded-ui ${alert ? "bg-warning-bg text-warning-text" : "bg-primary-subtle text-primary"}`}
        >
          <TileIcon size={18} weight="bold" aria-hidden="true" />
        </span>
        <span className="text-xs font-semibold uppercase tracking-wider">{label}</span>
      </div>
      <p className={`mt-3 truncate text-xl font-bold sm:text-2xl ${alert ? "text-warning-text" : "text-ink-primary"}`}>
        {value}
      </p>
      <p className="mt-1 truncate text-xs text-ink-muted">{hint}</p>
    </div>
  );
}
