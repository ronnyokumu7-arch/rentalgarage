// src/hooks/partner/portal/portalKeys.ts
// Cache keys carry the signed-in partner, so one partner's data is never shown to another on the same browser.
"use client";

import { usePartnerAuth } from "@/context/PartnerAuthProvider";
import type { LedgerQuery } from "@/lib/agency-partners/types";
import type { PortalTripQuery } from "@/lib/partner/types";

export function usePortalScope() {
  const { partner } = usePartnerAuth();
  const scope = ["partner-portal", partner?.id ?? null] as const;
  return { scope, ready: Boolean(partner) };
}

type Scope = ReturnType<typeof usePortalScope>["scope"];

export const portalKeys = {
  summary: (s: Scope) => [...s, "summary"] as const,
  cars: (s: Scope) => [...s, "cars"] as const,
  car: (s: Scope, id: number) => [...s, "car", id] as const,
  carOffers: (s: Scope) => [...s, "car-offers"] as const,
  carOffer: (s: Scope, id: number) => [...s, "car-offers", id] as const,
  timeOff: (s: Scope, vehicleId: number) => [...s, "time-off", vehicleId] as const,
  contracts: (s: Scope) => [...s, "contracts"] as const,
  contract: (s: Scope, id: number) => [...s, "contracts", id] as const,
  contractChanges: (s: Scope, id: number) => [...s, "contracts", id, "changes"] as const,
  contractVersions: (s: Scope, id: number) => [...s, "contracts", id, "versions"] as const,
  contractWording: (s: Scope, id: number) => [...s, "contracts", id, "wording"] as const,
  payoutDetails: (s: Scope) => [...s, "payout-details"] as const,
  trips: (s: Scope, q: PortalTripQuery) => [...s, "trips", q] as const,
  ledger: (s: Scope, q: LedgerQuery) => [...s, "ledger", q] as const,
  ledgerFilters: (s: Scope) => [...s, "ledger-filters"] as const,
  statement: (s: Scope, cycleStart: string | null) => [...s, "statement", cycleStart] as const,
};
