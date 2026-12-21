// src/components/partner/overview/OverviewHeader.tsx
// Greets the partner by name and names their agency.
import { greeting } from "@/lib/partner/format";

export default function OverviewHeader({ firstName, agencyName }: { firstName?: string; agencyName?: string }) {
  return (
    <header className="space-y-1">
      {agencyName && (
        <p className="text-xs font-semibold uppercase tracking-widest text-primary">Partner of {agencyName}</p>
      )}
      <h1 className="text-2xl font-bold text-ink-primary sm:text-3xl">
        {greeting()}
        {firstName ? `, ${firstName}` : ""}
      </h1>
      <p className="text-sm text-ink-muted">Here&apos;s how your cars are doing.</p>
    </header>
  );
}
