// src/lib/api/partnerPortal.ts
// The partner's own cars, trips and money (backend: app/partners/portal, /partner/*).
// Responses never include client details or the agency's client price.
// Partners may change only insurance, documents and features on their own cars.
import partnerApi from "@/lib/partner/api-client";
import type { CycleStatement, LedgerFilterOptions, LedgerQuery, MoneyEntry } from "@/lib/agency-partners/types";
import type {
  CarDocumentKind,
  PortalCar,
  PortalCarDetail,
  PortalCarUpdate,
  PortalPayoutDetails,
  PortalSummary,
  PortalTrip,
  PortalTripQuery,
  PortalTimeOff,
  TimeOffRequest,
  CarOffer,
  CarOfferStart,
  CarOfferUpdate,
} from "@/lib/partner/types";
import type {
  ClauseChange,
  ClauseChangeInput,
  ContractSignInput,
  ContractVersion,
  ContractWording,
  PartnerContract,
} from "@/lib/partner-contract/types";

export const PORTAL_TRIPS_PAGE = 20;
export const PORTAL_LEDGER_PAGE = 50;

export const partnerPortalApi = {
  summary: () => partnerApi.get<PortalSummary>("/partner/summary").then((r) => r.data),

  payoutDetails: () => partnerApi.get<PortalPayoutDetails>("/partner/payout-details").then((r) => r.data),

  cars: () => partnerApi.get<PortalCar[]>("/partner/cars").then((r) => r.data),

  car: (id: number) => partnerApi.get<PortalCarDetail>(`/partner/cars/${id}`).then((r) => r.data),

  updateCar: (id: number, data: PortalCarUpdate) =>
    partnerApi.patch<PortalCarDetail>(`/partner/cars/${id}`, data).then((r) => r.data),

  uploadCarDocument: (id: number, kind: CarDocumentKind, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return partnerApi
      .post<PortalCarDetail>(`/partner/cars/${id}/documents/${kind}`, form, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data);
  },

  /** A short-lived signed link (cloud storage), or null when the file must be downloaded instead. */
  carDocumentLink: (id: number, kind: CarDocumentKind) =>
    partnerApi
      .get<{ url: string | null }>(`/partner/cars/${id}/documents/${kind}`, { params: { link: 1 } })
      .then((r) => r.data.url),

  carDocumentFile: (id: number, kind: CarDocumentKind) =>
    partnerApi.get<Blob>(`/partner/cars/${id}/documents/${kind}`, { responseType: "blob" }).then((r) => r.data),

  // ── Cars offered to the agency ──
  carOffers: () => partnerApi.get<CarOffer[]>("/partner/car-submissions").then((r) => r.data),

  carOffer: (id: number) => partnerApi.get<CarOffer>(`/partner/car-submissions/${id}`).then((r) => r.data),

  startCarOffer: (data: CarOfferStart) =>
    partnerApi.post<CarOffer>("/partner/car-submissions", data).then((r) => r.data),

  updateCarOffer: (id: number, data: CarOfferUpdate) =>
    partnerApi.patch<CarOffer>(`/partner/car-submissions/${id}`, data).then((r) => r.data),

  uploadCarOfferDocument: (id: number, kind: CarDocumentKind, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return partnerApi
      .post<CarOffer>(`/partner/car-submissions/${id}/documents/${kind}`, form, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data);
  },

  carOfferDocumentLink: (id: number, kind: CarDocumentKind) =>
    partnerApi
      .get<{ url: string | null }>(`/partner/car-submissions/${id}/documents/${kind}`, { params: { link: 1 } })
      .then((r) => r.data.url),

  carOfferDocumentFile: (id: number, kind: CarDocumentKind) =>
    partnerApi
      .get<Blob>(`/partner/car-submissions/${id}/documents/${kind}`, { responseType: "blob" })
      .then((r) => r.data),

  sendCarOffer: (id: number) => partnerApi.post<CarOffer>(`/partner/car-submissions/${id}/submit`).then((r) => r.data),

  withdrawCarOffer: (id: number) =>
    partnerApi.post<CarOffer>(`/partner/car-submissions/${id}/withdraw`).then((r) => r.data),

  /** Time off the partner asked for, newest first (one car, or all). */
  timeOff: (vehicleId?: number) =>
    partnerApi
      .get<PortalTimeOff[]>("/partner/time-off", { params: vehicleId ? { vehicle_id: vehicleId } : {} })
      .then((r) => r.data),

  requestTimeOff: (data: TimeOffRequest) =>
    partnerApi.post<PortalTimeOff>("/partner/time-off", data).then((r) => r.data),

  cancelTimeOff: (id: number) => partnerApi.post<PortalTimeOff>(`/partner/time-off/${id}/cancel`).then((r) => r.data),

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

  // ── Contract ──
  contracts: () => partnerApi.get<PartnerContract[]>("/partner/contracts").then((r) => r.data),

  contract: (id: number) => partnerApi.get<PartnerContract>(`/partner/contracts/${id}`).then((r) => r.data),

  signContract: (id: number, data: ContractSignInput) =>
    partnerApi.post<PartnerContract>(`/partner/contracts/${id}/sign`, data).then((r) => r.data),

  /** A note, suggested wording changes, or both, instead of signing. */
  requestContractChanges: (id: number, note: string, changes: ClauseChangeInput[] = []) =>
    partnerApi
      .post<PartnerContract>(`/partner/contracts/${id}/request-changes`, { note: note || null, changes })
      .then((r) => r.data),

  contractChanges: (id: number) =>
    partnerApi.get<ClauseChange[]>(`/partner/contracts/${id}/changes`).then((r) => r.data),

  contractVersions: (id: number) =>
    partnerApi.get<ContractVersion[]>(`/partner/contracts/${id}/versions`).then((r) => r.data),

  contractWording: (id: number) =>
    partnerApi.get<ContractWording>(`/partner/contracts/${id}/wording`).then((r) => r.data),

  /** Suggest wording changes to the signed contract. */
  suggestContractChanges: (id: number, changes: ClauseChangeInput[]) =>
    partnerApi.post<ClauseChange[]>(`/partner/contracts/${id}/suggestions`, { changes }).then((r) => r.data),

  contractDocumentLink: (id: number) =>
    partnerApi
      .get<{ url: string | null }>(`/partner/contracts/${id}/document`, { params: { link: 1 } })
      .then((r) => r.data.url),

  contractDocumentFile: (id: number) =>
    partnerApi.get<Blob>(`/partner/contracts/${id}/document`, { responseType: "blob" }).then((r) => r.data),

  contractPdf: (id: number) =>
    partnerApi.get<Blob>(`/partner/contracts/${id}/pdf`, { responseType: "blob" }).then((r) => r.data),
};
