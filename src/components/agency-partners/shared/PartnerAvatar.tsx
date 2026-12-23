// src/components/agency-partners/shared/PartnerAvatar.tsx
// Initials on the brand tint, or on a status colour when `status` is given
// (lists use the partner's account status, the same as its Status pill).
import { AVATAR_TONE, type StatusInfo } from "@/lib/status";

const SIZES = { sm: "w-9 h-9 text-xs", md: "w-10 h-10 text-sm", lg: "w-14 h-14 text-lg" } as const;

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function PartnerAvatar({
  name,
  size = "md",
  status,
}: {
  name: string;
  size?: keyof typeof SIZES;
  status?: StatusInfo;
}) {
  const tint = status ? AVATAR_TONE[status.tone] : "border-primary/20 bg-primary-muted text-primary-text";
  return (
    <div
      aria-hidden={status ? undefined : true}
      title={status?.label}
      className={`${SIZES[size]} shrink-0 rounded-ui border ${tint} font-bold flex items-center justify-center`}
    >
      {initials(name)}
    </div>
  );
}
