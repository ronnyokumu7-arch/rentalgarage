// src/components/agency-partners/shared/PartnerAvatar.tsx
// Initials on the brand tint; size follows where it's shown.
const SIZES = { sm: "w-9 h-9 text-xs", md: "w-10 h-10 text-sm", lg: "w-14 h-14 text-lg" } as const;

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function PartnerAvatar({ name, size = "md" }: { name: string; size?: keyof typeof SIZES }) {
  return (
    <div
      aria-hidden="true"
      className={`${SIZES[size]} shrink-0 rounded-xl border border-primary/20 bg-primary-muted text-primary-text font-bold flex items-center justify-center`}
    >
      {initials(name)}
    </div>
  );
}
