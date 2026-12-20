// src/components/agency-partners/dialogs/RemoveVehicleDialog.tsx
// Take a car back from the partner (blocked by the server while it's on a trip).
"use client";

import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { usePartnerAction } from "@/hooks/agency-partners/usePartnerAction";
import { agencyPartnersApi } from "@/lib/api/agencyPartners";
import type { AgencyPartner, AssignedVehicle } from "@/lib/agency-partners/types";

interface RemoveVehicleDialogProps {
  partner: AgencyPartner;
  vehicle: AssignedVehicle;
  onClose: () => void;
}

export default function RemoveVehicleDialog({ partner, vehicle, onClose }: RemoveVehicleDialogProps) {
  const action = usePartnerAction(partner.id);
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
      message={`${partner.full_name} stops earning from this car. Money already earned stays owed. You can't do this while the car is on a trip.`}
      confirmLabel="Take back car"
    />
  );
}
