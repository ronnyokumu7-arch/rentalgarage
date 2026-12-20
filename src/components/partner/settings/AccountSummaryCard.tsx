// src/components/partner/settings/AccountSummaryCard.tsx
import { UserCircle } from "@phosphor-icons/react";
import SectionCard from "@/components/ui/SectionCard";
import Avatar from "@/components/ui/Avatar";
import type { Partner } from "@/lib/partner/types";

const formatDateTime = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "—";

export default function AccountSummaryCard({ partner }: { partner: Partner }) {
  const rows = [
    { label: "Email", value: partner.email },
    { label: "Phone", value: partner.phone_number ?? "—" },
    { label: "Last sign-in", value: formatDateTime(partner.last_login_at) },
  ];

  return (
    <SectionCard title="Account" subtitle="Your partner profile" icon={UserCircle}>
      <div className="flex items-center gap-4 mb-6">
        <Avatar name={partner.full_name} src={partner.avatar_url} size="lg" />
        <div className="min-w-0">
          <p className="text-base font-bold text-ink-primary truncate">{partner.full_name}</p>
          <p className={`text-xs font-semibold ${partner.email_verified ? "text-success" : "text-ink-subtle"}`}>
            {partner.email_verified ? "Email verified" : "Email not verified"}
          </p>
        </div>
      </div>
      <dl className="divide-y divide-surface-border">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center justify-between gap-4 py-3 text-sm">
            <dt className="text-ink-muted">{row.label}</dt>
            <dd className="text-ink-primary font-medium truncate">{row.value}</dd>
          </div>
        ))}
      </dl>
    </SectionCard>
  );
}
