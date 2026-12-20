// src/components/agency-partners/dialogs/ReverseEntryModal.tsx
// Money entries are never edited or deleted: a mistake is cancelled by a reversal.
"use client";

import ReasonModal from "@/components/agency-partners/dialogs/ReasonModal";
import { usePartnerAction } from "@/hooks/agency-partners/usePartnerAction";
import { agencyPartnersApi } from "@/lib/api/agencyPartners";
import { entryTitle, formatDay, money } from "@/lib/agency-partners/format";
import type { LedgerEntry } from "@/lib/agency-partners/types";

interface ReverseEntryModalProps {
  partnerId: number;
  entry: LedgerEntry;
  onClose: () => void;
}

export default function ReverseEntryModal({ partnerId, entry, onClose }: ReverseEntryModalProps) {
  const action = usePartnerAction(partnerId);
  return (
    <ReasonModal
      title="Reverse this entry?"
      subtitle={`${entryTitle(entry)} · ${money(entry.amount)} · ${formatDay(entry.created_at)}`}
      description="A matching entry cancels it out. Both stay in the history, so the partner can see what changed. This can't be undone."
      submitLabel="Reverse entry"
      submitting={action.submitting}
      error={action.error}
      fieldError={action.fieldErrors.reason}
      onClose={onClose}
      onSubmit={async (reason) => {
        if (await action.submit(() => agencyPartnersApi.reverseEntry(partnerId, entry.id, reason))) onClose();
      }}
    />
  );
}
