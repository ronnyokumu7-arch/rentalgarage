// src/components/agency-partners/dialogs/TimeOffNoteModal.tsx
// Decline a request, or release approved days. Both need a note the partner will read.
"use client";

import ReasonModal from "@/components/agency-partners/dialogs/ReasonModal";
import { usePartnerAction } from "@/hooks/agency-partners/usePartnerAction";
import { agencyPartnersApi } from "@/lib/api/agencyPartners";
import { addDays, dayRange, formatDay, TIME_OFF_KIND, todayInNairobi } from "@/lib/agency-partners/format";
import type { AgencyPartner, PartnerTimeOff } from "@/lib/agency-partners/types";

const COPY = {
  decline: {
    title: "Decline time off?",
    description: "The car stays available for bookings.",
    submit: "Decline request",
  },
  release: {
    title: "Cancel approved time off?",
    description: "The car can be booked on these days again.",
    submit: "Cancel time off",
  },
  /** Time off already under way: the days used stay, the rest is released. */
  endEarly: {
    title: "End this time off early?",
    description: "",
    submit: "End time off today",
  },
} as const;

interface Props {
  mode: keyof typeof COPY;
  partner: AgencyPartner;
  request: PartnerTimeOff;
  onClose: () => void;
}

export default function TimeOffNoteModal({ mode, partner, request, onClose }: Props) {
  const action = usePartnerAction(partner.id);
  const today = todayInNairobi();
  const started = mode === "release" && request.starts_on < today;
  const copy = COPY[started ? "endEarly" : mode];
  const description = started
    ? `The days up to ${formatDay(addDays(today, -1))} stay as time off${request.kind === "personal" && request.cost ? " and are still charged" : ""}. The car can be booked from today.`
    : copy.description;
  const send = mode === "decline" ? agencyPartnersApi.declineTimeOff : agencyPartnersApi.releaseTimeOff;
  return (
    <ReasonModal
      title={copy.title}
      subtitle={`${request.plate_number ?? "Car"} · ${TIME_OFF_KIND[request.kind]} · ${dayRange(request.starts_on, request.ends_on)}`}
      description={`${description} ${partner.full_name} sees your note.`}
      label="Note for the partner"
      submitLabel={copy.submit}
      submitting={action.submitting}
      error={action.error}
      fieldError={action.fieldErrors.note}
      onClose={onClose}
      onSubmit={async (note) => {
        if (await action.submit(() => send(partner.id, request.id, note))) onClose();
      }}
    />
  );
}
