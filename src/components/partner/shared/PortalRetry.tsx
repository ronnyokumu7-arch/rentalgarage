// src/components/partner/shared/PortalRetry.tsx
// Shown when a section couldn't load. The partner stays signed in.
import { WarningCircle } from "@phosphor-icons/react";

export default function PortalRetry({ what, onRetry }: { what: string; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-surface-border bg-surface px-6 py-10 text-center">
      <WarningCircle size={28} weight="duotone" className="text-danger" aria-hidden="true" />
      <p className="text-sm text-ink-muted">We couldn&apos;t load {what}. Check your connection and try again.</p>
      <button type="button" onClick={onRetry} className="btn-outline rounded-lg px-4 py-2 text-sm font-semibold">
        Try again
      </button>
    </div>
  );
}
