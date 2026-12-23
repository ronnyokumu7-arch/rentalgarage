// src/components/partner/settings/PayoutDetailsCard.tsx
// Where the agency sends the partner's money. Read-only: changes go through the agency.
"use client";

import { Bank, DeviceMobile, ShieldCheck, Wallet } from "@phosphor-icons/react";
import type { Icon } from "@phosphor-icons/react";
import SkeletonCard from "@/components/ui/SkeletonCard";
import PortalCard from "@/components/partner/shared/PortalCard";
import PortalRetry from "@/components/partner/shared/PortalRetry";
import SendPayoutDetails from "@/components/partner/settings/SendPayoutDetails";
import { payoutDetailsMissing, usePortalPayoutDetails } from "@/hooks/partner/portal/usePortalPayoutDetails";
import type { PortalAgency } from "@/lib/partner/types";

function Method({ icon: MethodIcon, title, lines }: { icon: Icon; title: string; lines: string[] }) {
  const empty = lines.length === 0;
  return (
    <div className="flex min-w-0 items-start gap-4 rounded-ui border border-surface-border bg-surface-warm p-5">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-ui bg-surface-sunken text-ink-secondary">
        <MethodIcon size={20} weight="duotone" aria-hidden="true" />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">{title}</p>
        {empty ? (
          <p className="mt-1 text-sm text-ink-muted">Not added yet</p>
        ) : (
          lines.map((line, i) => (
            <p
              key={line}
              className={`truncate ${i === 0 ? "mt-1 text-sm font-semibold text-ink-primary" : "text-xs text-ink-muted"}`}
            >
              {line}
            </p>
          ))
        )}
      </div>
    </div>
  );
}

export default function PayoutDetailsCard({ agency }: { agency?: PortalAgency }) {
  const agencyName = agency?.name;
  const details = usePortalPayoutDetails();
  const d = details.data;
  const bankLines = d
    ? [d.bank_name, d.bank_account_name, d.bank_account_last4 ? `Account ending ${d.bank_account_last4}` : null].filter(
        (x): x is string => Boolean(x)
      )
    : [];

  return (
    <PortalCard
      icon={Wallet}
      title="Where you're paid"
      description="Your agency sends your payouts here."
      footer={
        <p className="flex items-start gap-2 text-xs text-ink-muted">
          <ShieldCheck size={16} weight="duotone" aria-hidden="true" className="mt-px shrink-0 text-success" />
          To change these, contact {agencyName ?? "your agency"}. Only they can change them, so nobody can redirect your
          money even if they get into your account.
        </p>
      }
    >
      {details.isPending ? (
        <SkeletonCard variant="list" rows={2} />
      ) : details.isError || !d ? (
        <PortalRetry what="your payout details" onRetry={() => void details.refetch()} />
      ) : (
        <>
          {payoutDetailsMissing(d) && <SendPayoutDetails agency={agency} />}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Method icon={DeviceMobile} title="M-Pesa" lines={d.mpesa_phone ? [d.mpesa_phone] : []} />
            <Method icon={Bank} title="Bank" lines={bankLines} />
          </div>
        </>
      )}
    </PortalCard>
  );
}
