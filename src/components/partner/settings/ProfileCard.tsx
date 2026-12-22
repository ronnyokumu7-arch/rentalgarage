// src/components/partner/settings/ProfileCard.tsx
// Who is signed in, and the account facts they may want to check.
"use client";

import { CheckCircle, WarningCircle } from "@phosphor-icons/react";
import Avatar from "@/components/ui/Avatar";
import EditableFact from "@/components/partner/settings/EditableFact";
import EmailModal from "@/components/partner/settings/EmailModal";
import PhoneModal from "@/components/partner/settings/PhoneModal";
import { formatDateTime } from "@/lib/partner/format";
import type { Partner } from "@/lib/partner/types";

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-3">
      <dt className="shrink-0 text-sm text-ink-muted">{label}</dt>
      <dd className="min-w-0 truncate text-right text-sm font-semibold text-ink-primary" title={value}>
        {value}
      </dd>
    </div>
  );
}

export default function ProfileCard({ partner, agencyName }: { partner: Partner; agencyName?: string }) {
  return (
    <section className="min-w-0 overflow-hidden rounded-3xl border border-surface-border bg-surface shadow-card">
      <div className="relative bg-gradient-brand px-6 pb-12 pt-6 sm:px-8">
        <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-16 h-40 w-40 rounded-full bg-on-brand/10 blur-2xl" />
        <p className="relative text-xs font-semibold uppercase tracking-widest text-on-brand/80">
          {agencyName ? `Partner of ${agencyName}` : "Partner account"}
        </p>
      </div>
      <div className="-mt-8 px-6 pb-6 sm:px-8 sm:pb-8">
        <div className="inline-flex rounded-full bg-surface p-1 shadow-md">
          <Avatar name={partner.full_name} src={partner.avatar_url} size="xl" />
        </div>
        <p className="mt-3 truncate text-xl font-bold text-ink-primary">{partner.full_name}</p>
        <p
          className={`mt-1 inline-flex items-center gap-1.5 text-xs font-semibold ${
            partner.email_verified ? "text-success-text" : "text-warning-text"
          }`}
        >
          {partner.email_verified ? (
            <CheckCircle size={14} weight="fill" aria-hidden="true" />
          ) : (
            <WarningCircle size={14} weight="fill" aria-hidden="true" />
          )}
          {partner.email_verified ? "Email verified" : "Email not verified"}
        </p>

        <dl className="mt-5 divide-y divide-surface-border border-t border-surface-border">
          <EditableFact
            label="Email"
            value={partner.email}
            dialog={(close) => <EmailModal currentEmail={partner.email} onClose={close} />}
          />
          <EditableFact
            label="Phone"
            value={partner.phone_number ?? null}
            dialog={(close) => <PhoneModal agencyName={agencyName} onClose={close} />}
          />
          <Fact label="Last sign-in" value={partner.last_login_at ? formatDateTime(partner.last_login_at) : "—"} />
        </dl>
      </div>
    </section>
  );
}
