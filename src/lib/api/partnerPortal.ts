// src/lib/api/partnerPortal.ts
// The partner's own cars, trips and money (backend: app/partners/portal, /partner/*).
// Read-only. Responses never include client details or the agency's client price.
import partnerApi from "@/lib/partner/api-client";
import type { CycleStatement, LedgerFilterOptions, LedgerQuery, MoneyEntry } from "@/lib/agency-partners/types";
import type { PortalCar, PortalPayoutDetails, PortalSummary, PortalTrip, PortalTripQuery } from "@/lib/partner/types";

export const PORTAL_TRIPS_PAGE = 20;
export const PORTAL_LEDGER_PAGE = 50;

export const partnerPortalApi = {
  summary: () => partnerApi.get<PortalSummary>("/partner/summary").then((r) => r.data),

  payoutDetails: () => partnerApi.get<PortalPayoutDetails>("/partner/payout-details").then((r) => r.data),

  cars: () => partnerApi.get<PortalCar[]>("/partner/cars").then((r) => r.data),

  trips: (query: PortalTripQuery, beforeId?: number) =>
    partnerApi
      .get<PortalTrip[]>("/partner/trips", {
        params: { limit: PORTAL_TRIPS_PAGE, ...query, ...(beforeId ? { before_id: beforeId } : {}) },
      })
      .then((r) => r.data),

  ledger: (query: LedgerQuery, beforeId?: number) =>
    partnerApi
      .get<MoneyEntry[]>("/partner/ledger", {
        params: { limit: PORTAL_LEDGER_PAGE, ...query, ...(beforeId ? { before_id: beforeId } : {}) },
      })
      .then((r) => r.data),

  ledgerFilters: () => partnerApi.get<LedgerFilterOptions>("/partner/ledger/filters").then((r) => r.data),

  statement: (cycleStart?: string) =>
    partnerApi
      .get<CycleStatement | null>("/partner/statement", { params: cycleStart ? { cycle_start: cycleStart } : {} })
      .then((r) => r.data),
};
