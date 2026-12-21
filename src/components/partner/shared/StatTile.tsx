// src/components/partner/shared/StatTile.tsx
// One headline number with a label and a short explanation.
import type { Icon } from "@phosphor-icons/react";

interface Props {
  label: string;
  value: string;
  hint?: string;
  icon: Icon;
}

export default function StatTile({ label, value, hint, icon: TileIcon }: Props) {
  return (
    <div className="flex min-w-0 items-start gap-4 rounded-2xl border border-surface-border bg-surface p-5 shadow-card">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-subtle text-primary">
        <TileIcon size={20} weight="duotone" aria-hidden="true" />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">{label}</p>
        <p className="mt-1 truncate text-2xl font-bold tabular-nums text-ink-primary">{value}</p>
        {hint && <p className="mt-0.5 text-xs text-ink-muted">{hint}</p>}
      </div>
    </div>
  );
}
