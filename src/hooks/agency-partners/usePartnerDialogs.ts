// src/hooks/agency-partners/usePartnerDialogs.ts
// Which dialog is open on the partner page (only one at a time).
"use client";

import { useCallback, useState } from "react";
import type { AssignedVehicle, LedgerEntry } from "@/lib/agency-partners/types";

export type PartnerDialog =
  | { kind: "edit" }
  | { kind: "email" }
  | { kind: "suspend" }
  | { kind: "reactivate" }
  | { kind: "access" }
  | { kind: "activate" }
  | { kind: "end" }
  | { kind: "assign" }
  | { kind: "rate"; vehicle: AssignedVehicle }
  | { kind: "remove"; vehicle: AssignedVehicle }
  | { kind: "payout" }
  | { kind: "deduction" }
  | { kind: "reverse"; entry: LedgerEntry };

export function usePartnerDialogs() {
  const [dialog, setDialog] = useState<PartnerDialog | null>(null);
  const open = useCallback((next: PartnerDialog) => setDialog(next), []);
  const close = useCallback(() => setDialog(null), []);
  return { dialog, open, close };
}

export type PartnerDialogs = ReturnType<typeof usePartnerDialogs>;
