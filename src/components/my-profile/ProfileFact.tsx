// src/components/my-profile/ProfileFact.tsx
// A read-only profile row (name, role, agency, last sign-in...). Empty shows "Not added".
export default function ProfileFact({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-3">
      <dt className="shrink-0 text-sm text-ink-muted">{label}</dt>
      <dd
        className={`min-w-0 truncate text-right text-sm ${value ? "font-semibold text-ink-primary" : "text-ink-muted"}`}
        title={value ?? undefined}
      >
        {value || "Not added"}
      </dd>
    </div>
  );
}
