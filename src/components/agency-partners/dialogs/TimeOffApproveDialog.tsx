// src/components/agency-partners/dialogs/TimeOffApproveDialog.tsx
// Approving keeps the car free from bookings on those days. A service also becomes a task.
"use client";

import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { usePartnerAction } from "@/hooks/agency-partners/usePartnerAction";
import { agencyPartnersApi } from "@/lib/api/agencyPartners";
import { dayRange, money } from "@/lib/agency-partners/format";
import type { AgencyPartner, PartnerTimeOff } from "@/lib/agency-partners/types";

interface Props {
  partner: AgencyPartner;
  request: PartnerTimeOff;
  onClose: () => void;
}

export default function TimeOffApproveDialog({ partner, request, onClose }: Props) {
  const action = usePartnerAction(partner.id);
  const car = request.plate_number ?? "The car";
  const service =
    request.kind === "service" ? " A maintenance task is created for the first day, assigned to you." : "";
  const cost =
    request.cost && Number(request.cost) > 0
      ? ` ${money(request.cost)} is taken from ${partner.full_name}'s pay, a day at a time as the days pass.`
      : "";
  return (
    <ConfirmDialog
      open
      onClose={() => !action.submitting && onClose()}
      onConfirm={async () => {
        if (await action.submit(() => agencyPartnersApi.approveTimeOff(partner.id, request.id))) onClose();
      }}
      loading={action.submitting}
      variant="success"
      title="Approve time off?"
      message={`${car} can't be booked on ${dayRange(request.starts_on, request.ends_on)}.${service}${cost} ${partner.full_name} is told straight away.`}
      confirmLabel="Approve"
    />
  );
}
