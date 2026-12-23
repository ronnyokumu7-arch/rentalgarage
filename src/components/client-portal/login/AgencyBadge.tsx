// src/components/client-portal/login/AgencyBadge.tsx
// The agency a client is signing in to: logo (or icon) and name.
import { Building } from "@phosphor-icons/react";

interface AgencyBadgeProps {
  name: string;
  logoUrl?: string | null;
}

export default function AgencyBadge({ name, logoUrl }: AgencyBadgeProps) {
  return (
    <div className="flex items-center gap-3 px-3 py-2.5 rounded-ui border border-success-border bg-success-bg">
      <AgencyMark name={name} logoUrl={logoUrl} />
      <span className="flex-1 text-sm font-semibold text-ink-primary truncate">{name}</span>
    </div>
  );
}

export function AgencyMark({ name, logoUrl }: AgencyBadgeProps) {
  if (logoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={logoUrl} alt={`${name} logo`} className="w-8 h-8 rounded-ui object-contain bg-surface shrink-0" />
    );
  }
  return (
    <span className="w-8 h-8 rounded-ui bg-primary-muted flex items-center justify-center shrink-0">
      <Building size={16} weight="bold" className="text-primary" aria-hidden="true" />
    </span>
  );
}
