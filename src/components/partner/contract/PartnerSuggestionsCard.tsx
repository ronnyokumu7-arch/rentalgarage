// src/components/partner/contract/PartnerSuggestionsCard.tsx
// The partner's suggestions that still matter now and the agency's answers, plus the agency's own changes
// after signing. Settled ones move to the contract history at the bottom of the page.
import { ChatsCircle } from "@phosphor-icons/react";
import ClauseChangeCard from "@/components/partner-contract/ClauseChangeCard";
import PortalCard from "@/components/partner/shared/PortalCard";
import type { ClauseChange } from "@/lib/partner-contract/types";

interface Props {
  changes: ClauseChange[];
  partnerName: string;
  agencyName: string;
  signed: boolean;
}

export default function PartnerSuggestionsCard({ changes, partnerName, agencyName, signed }: Props) {
  // Before signing the agency's own changes show in "What changed"; after signing they wait for an add-on.
  const shown = changes
    .filter((c) => c.status !== "withdrawn" && (c.proposed_by === "partner" || signed))
    .sort((a, b) => b.round - a.round || a.id - b.id);
  if (shown.length === 0) return null;
  return (
    <PortalCard
      icon={ChatsCircle}
      title={signed ? "Suggested changes" : "Your suggestions"}
      description={
        signed
          ? "Accepted changes come to you in an add-on to sign. Until then the contract stays as signed."
          : `${agencyName}'s answer to each one. Accepted ones are in the newest version.`
      }
    >
      <div className="space-y-3">
        {shown.map((c) => (
          <ClauseChangeCard key={c.id} change={c} side="partner" partnerName={partnerName} agencyName={agencyName} />
        ))}
      </div>
    </PortalCard>
  );
}
