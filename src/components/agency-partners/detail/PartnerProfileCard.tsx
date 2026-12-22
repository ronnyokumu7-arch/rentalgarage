// src/components/agency-partners/detail/PartnerProfileCard.tsx
// Contact and payout details, and account facts.
import { Bank, Clock, IdentificationCard, Phone, Wallet } from "@phosphor-icons/react";
import FormAlert from "@/components/auth/FormAlert";
import InfoGrid from "@/components/ui/InfoGrid";
import SectionCard from "@/components/ui/SectionCard";
import { formatDateTime, formatDay, inviteNotice } from "@/lib/agency-partners/format";
import type { AgencyPartner } from "@/lib/agency-partners/types";

const or = (value: string | null | undefined, fallback = "—") => (value && value.trim() ? value : fallback);

function bankText(p: AgencyPartner): string {
  const parts = [p.bank_name, p.bank_account_number, p.bank_account_name].filter((x) => x && x.trim());
  return parts.length ? parts.join(" · ") : "—";
}

const hasPayoutDetails = (p: AgencyPartner) =>
  Boolean(p.mpesa_phone?.trim() || p.bank_account_number?.trim());

export default function PartnerProfileCard({ partner, onEdit }: { partner: AgencyPartner; onEdit: () => void }) {
  const invite = partner.account_status === "invited" ? inviteNotice(partner.invite_expires_at) : null;
  return (
    <SectionCard
      title="Contact & payout details"
      icon={IdentificationCard}
      actions={
        <button type="button" onClick={onEdit} className="btn-ghost rounded-lg px-3 py-1.5 text-xs font-semibold">
          Edit
        </button>
      }
    >
      <div className="space-y-4">
        {partner.is_suspended && (
          <FormAlert tone="error">
            Suspended{partner.suspension_reason ? `: ${partner.suspension_reason}` : "."} They can&apos;t sign in.
          </FormAlert>
        )}
        {invite && <FormAlert tone={invite.expired ? "error" : "info"}>{invite.text}</FormAlert>}
        {!hasPayoutDetails(partner) && (
          <FormAlert tone="warning">
            No M-Pesa number or bank account yet, so you have nowhere to send their payouts. Only you can add these.{" "}
            <button type="button" onClick={onEdit} className="font-semibold underline underline-offset-2">
              Add payout details
            </button>
          </FormAlert>
        )}
        <InfoGrid
          columns={1}
          compact
          items={[
            { label: "Phone", value: or(partner.phone_number), icon: Phone },
            { label: "ID number", value: or(partner.id_number), icon: IdentificationCard },
            { label: "M-Pesa", value: or(partner.mpesa_phone), icon: Wallet },
            { label: "Bank", value: bankText(partner), icon: Bank },
            {
              label: "Last sign-in",
              value: partner.last_login_at ? formatDateTime(partner.last_login_at) : "Never",
              icon: Clock,
            },
            { label: "Partner since", value: formatDay(partner.created_at) },
          ]}
        />
      </div>
    </SectionCard>
  );
}
