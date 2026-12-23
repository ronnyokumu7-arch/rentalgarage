// src/hooks/agency-partners/agencyPartnerKeys.ts
// Query keys carry the signed-in user and agency, so one admin's cached
// partners can never be shown to another account on the same browser.
"use client";

import { useAuth } from "@/context/auth-context";

export function useAgencyPartnerScope() {
  const { user } = useAuth();
  const scope = ["agency-partners", user?.id ?? null, user?.tenant_id ?? null] as const;
  const isAdmin = user?.role === "tenant_admin" && Boolean(user?.tenant_id);
  return { scope, isAdmin, ready: Boolean(user) };
}

export type AgencyPartnerScope = ReturnType<typeof useAgencyPartnerScope>["scope"];

export const agencyPartnerKeys = {
  all: (scope: AgencyPartnerScope) => scope,
  list: (scope: AgencyPartnerScope) => [...scope, "list"] as const,
  partner: (scope: AgencyPartnerScope, id: number) => [...scope, "partner", id] as const,
  detail: (scope: AgencyPartnerScope, id: number) => [...scope, "partner", id, "detail"] as const,
  ledger: (scope: AgencyPartnerScope, id: number) => [...scope, "partner", id, "ledger"] as const,
  ledgerFilters: (scope: AgencyPartnerScope, id: number) => [...scope, "partner", id, "ledger-filters"] as const,
  timeOff: (scope: AgencyPartnerScope, id: number) => [...scope, "partner", id, "time-off"] as const,
  carOffers: (scope: AgencyPartnerScope, id: number) => [...scope, "partner", id, "car-offers"] as const,
  contracts: (scope: AgencyPartnerScope, id: number) => [...scope, "partner", id, "contracts"] as const,
  /** Under the partner's key, so every partner action refreshes it. */
  contractWording: (
    scope: AgencyPartnerScope,
    id: number,
    contractId: number,
    part: "changes" | "versions" | "wording"
  ) => [...scope, "partner", id, "contract", contractId, part] as const,
  contractPreview: (scope: AgencyPartnerScope, id: number, startsOn: string | null, leaseMonths: number | null) =>
    [...scope, "partner", id, "contract-preview", startsOn, leaseMonths] as const,
  addendumPreview: (scope: AgencyPartnerScope, id: number, leaseMonths: number | null) =>
    [...scope, "partner", id, "addendum-preview", leaseMonths] as const,
  contractTemplate: (scope: AgencyPartnerScope) => [...scope, "contract-template"] as const,
  assignable: (scope: AgencyPartnerScope) => [...scope, "assignable-vehicles"] as const,
};
