// src/components/booking-detail/EffectList.tsx
// "What will happen" box shown before a change is saved (cancel, change dates…).
import type { ReactNode } from "react";
import type { Icon } from "@phosphor-icons/react";

export function Effect({ icon: IconCmp, children }: { icon: Icon; children: ReactNode }) {
  return (
    <li className="flex items-start gap-3 text-sm text-ink-secondary">
      <IconCmp size={18} weight="bold" aria-hidden="true" className="mt-0.5 shrink-0 text-primary" />
      <span>{children}</span>
    </li>
  );
}

export default function EffectList({ children, testId }: { children: ReactNode; testId?: string }) {
  return (
    <div className="rounded-ui border border-surface-border bg-surface-sunken p-4">
      <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-muted">What will happen</p>
      <ul className="space-y-2.5" data-effects={testId}>
        {children}
      </ul>
    </div>
  );
}
