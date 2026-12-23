// src/components/agency-partners/detail/PartnerDetailHeader.tsx
// Back link, who the partner is, their account state and account actions.
"use client";

import Link from "next/link";
import { ArrowLeft, ArrowCounterClockwise, Envelope, LinkSimple, PencilSimple, Prohibit } from "@phosphor-icons/react";
import ActionMenu from "@/components/ui/ActionMenu";
import PartnerAvatar from "@/components/agency-partners/shared/PartnerAvatar";
import StatusBadge from "@/components/ui/StatusBadge";
import { statusOf, PARTNER_ACCOUNT_STATUS } from "@/lib/status";
import type { PartnerDialogs } from "@/hooks/agency-partners/usePartnerDialogs";
import { PARTNERS_PATH } from "@/lib/agency-partners/format";
import type { AgencyPartner } from "@/lib/agency-partners/types";

export default function PartnerDetailHeader({ partner, dialogs }: { partner: AgencyPartner; dialogs: PartnerDialogs }) {
  const invited = partner.account_status === "invited";
  const items = [
    { label: "Edit details", icon: PencilSimple, onClick: () => dialogs.open({ kind: "edit" }) },
    { label: "Change email", icon: Envelope, onClick: () => dialogs.open({ kind: "email" }) },
    {
      label: invited ? "Re-send invite" : "Send sign-in link",
      icon: LinkSimple,
      disabled: partner.is_suspended,
      onClick: () => dialogs.open({ kind: "access" }),
    },
    partner.is_suspended
      ? { label: "Reactivate", icon: ArrowCounterClockwise, onClick: () => dialogs.open({ kind: "reactivate" }) }
      : {
          label: "Suspend",
          icon: Prohibit,
          variant: "danger" as const,
          onClick: () => dialogs.open({ kind: "suspend" }),
        },
  ];

  return (
    <div className="space-y-4">
      <Link
        href={PARTNERS_PATH}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted hover:text-primary transition-colors"
      >
        <ArrowLeft size={14} aria-hidden="true" />
        Partners
      </Link>
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <PartnerAvatar name={partner.full_name} size="lg" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-xl sm:text-2xl font-bold tracking-tight text-ink-primary">
                {partner.full_name}
              </h1>
              <StatusBadge {...statusOf(PARTNER_ACCOUNT_STATUS, partner.account_status)} />
            </div>
            <p className="mt-0.5 truncate text-sm text-ink-muted">{partner.email}</p>
          </div>
        </div>
        <ActionMenu items={items} />
      </div>
    </div>
  );
}
