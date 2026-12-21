// src/components/partner/shared/PlateBadge.tsx
// A number plate, styled like one.
export default function PlateBadge({ plate }: { plate: string }) {
  return (
    <span className="plate-number inline-flex items-center rounded-md border border-surface-border-strong bg-surface-sunken px-2 py-0.5 text-[11px] font-bold uppercase text-ink-primary">
      {plate}
    </span>
  );
}
