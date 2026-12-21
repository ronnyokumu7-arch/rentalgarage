// src/components/agency-partners/dialogs/RemoveVehicleDialog.tsx
// Take a car back from the partner (blocked by the server while it's on a trip).
"use client";

import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { usePartnerAction } from "@/hooks/agency-partners/usePartnerAction";
import { usePartnerContracts } from "@/hooks/agency-partners/usePartnerContracts";
import { agencyPartnersApi } from "@/lib/api/agencyPartners";
import type { AgencyPartner, AssignedVehicle } from "@/lib/agency-partners/types";
import { signedContract } from "@/lib/partner-contract/format";

interface RemoveVehicleDialogProps {
  partner: AgencyPartner;
  vehicle: AssignedVehicle;
  live: boolean;
  onClose: () => void;
}

export default function RemoveVehicleDialog({ partner, vehicle, live, onClose }: RemoveVehicleDialogProps) {
  const action = usePartnerAction(partner.id);
  const { contracts } = usePartnerContracts(partner.id);
  const notice = live && !vehicle.waiting_for_contract && signedContract(contracts) !== null;
  return (
    <ConfirmDialog
      open
      onClose={() => !action.submitting && onClose()}
      onConfirm={async () => {
        if (await action.submit(() => agencyPartnersApi.removeVehicle(partner.id, vehicle.vehicle_id))) onClose();
      }}
      loading={action.submitting}
      variant="warning"
      title={`Take back ${vehicle.plate_number}?`}
      message={`${partner.full_name} stops earning from this car. Money already earned stays owed.${
        notice ? " A notice goes into their contract history." : ""
      } You can't do this while the car is on a trip.`}
      confirmLabel="Take back car"
    />
  );
}
