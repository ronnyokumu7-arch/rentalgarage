// src/hooks/agency-partners/usePartnerDialogs.ts
// Which dialog is open on the partner page (only one at a time).
"use client";

import { useCallback, useState } from "react";
import type { AssignedVehicle, CarOffer, MoneyEntry, PartnerTimeOff } from "@/lib/agency-partners/types";
import type { PartnerContract } from "@/lib/partner-contract/types";

export type PartnerDialog =
  | { kind: "edit" }
  | { kind: "email" }
  | { kind: "suspend" }
  | { kind: "reactivate" }
  | { kind: "access" }
  | { kind: "paperContract" }
  | { kind: "paperAddendum" }
  | { kind: "cancelContract"; contract: PartnerContract }
  | { kind: "end" }
  | { kind: "assign" }
  | { kind: "rate"; vehicle: AssignedVehicle }
  | { kind: "remove"; vehicle: AssignedVehicle }
  | { kind: "payout" }
  | { kind: "deduction" }
  | { kind: "reverse"; entry: MoneyEntry }
  | { kind: "approveTimeOff"; request: PartnerTimeOff }
  | { kind: "declineTimeOff"; request: PartnerTimeOff }
  | { kind: "releaseTimeOff"; request: PartnerTimeOff }
  | { kind: "approveCar"; offer: CarOffer }
  | { kind: "carChanges"; offer: CarOffer }
  | { kind: "declineCar"; offer: CarOffer };

export function usePartnerDialogs() {
  const [dialog, setDialog] = useState<PartnerDialog | null>(null);
  const open = useCallback((next: PartnerDialog) => setDialog(next), []);
  const close = useCallback(() => setDialog(null), []);
  return { dialog, open, close };
}

export type PartnerDialogs = ReturnType<typeof usePartnerDialogs>;
