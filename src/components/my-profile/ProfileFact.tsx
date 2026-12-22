// src/components/my-profile/ProfileFact.tsx
// A read-only profile row (role, agency, last sign-in...).
export default function ProfileFact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-3">
      <dt className="shrink-0 text-sm text-ink-muted">{label}</dt>
      <dd className="min-w-0 truncate text-right text-sm font-semibold text-ink-primary" title={value}>
        {value}
      </dd>
    </div>
  );
}
