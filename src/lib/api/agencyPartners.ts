// src/lib/api/agencyPartners.ts
// Agency-side partner management (backend: app/partners/agency, /partners/*).
// The staff api-client shows the backend's title/message toast for every call.
// Writes use `quiet` instead: every partner form/dialog shows the server's error
// itself (usePartnerAction), so an error toast would say it twice (success toasts stay). The few one-click
// confirms with no message area (reactivate, access link, remove car, approve
// time off) keep apiClient and its toast.
import apiClient from "@/lib/api-client";
import type { AxiosRequestConfig } from "axios";
import type {
  AssignableVehicle,
  AssignedVehicle,
  CarRateInput,
  DeductionInput,
  LedgerEntry,
  LedgerFilterOptions,
  LedgerQuery,
  MoneyResult,
  PartnerAgreement,
  PartnerDetail,
  PartnerInviteInput,
  PartnerListItem,
  PartnerResult,
  PartnerUpdateInput,
  PayoutInput,
  PartnerTimeOff,
  CarOffer,
  CarOfferApproval,
} from "@/lib/agency-partners/types";
import type {
  ClauseChange,
  ClauseChangeInput,
  ContractSignInput,
  ContractTemplate,
  ContractTerms,
  ContractVersion,
  ContractWording,
  PartnerContract,
  TemplateClauseInput,
} from "@/lib/partner-contract/types";

const base = (id: number) => `/partners/${id}`;

export const LEDGER_PAGE_SIZE = 50;

const QUIET = { skipErrorToast: true } as const;
const quiet = {
  post: <T>(url: string, data?: unknown, config?: AxiosRequestConfig) =>
    apiClient.post<T>(url, data, { ...config, ...QUIET }),
  patch: <T>(url: string, data?: unknown, config?: AxiosRequestConfig) =>
    apiClient.patch<T>(url, data, { ...config, ...QUIET }),
  put: <T>(url: string, data?: unknown, config?: AxiosRequestConfig) =>
    apiClient.put<T>(url, data, { ...config, ...QUIET }),
  delete: <T>(url: string, config?: AxiosRequestConfig) => apiClient.delete<T>(url, { ...config, ...QUIET }),
};

export const agencyPartnersApi = {
  // ── Partners ────────────────────────────────────────────────────────────
  list: () => apiClient.get<PartnerListItem[]>("/partners").then((r) => r.data),

  get: (id: number) => apiClient.get<PartnerDetail>(base(id)).then((r) => r.data),

  invite: (data: PartnerInviteInput) => quiet.post<PartnerResult>("/partners", data).then((r) => r.data),

  update: (id: number, data: PartnerUpdateInput) => quiet.patch<PartnerResult>(base(id), data).then((r) => r.data),

  changeEmail: (id: number, email: string) =>
    quiet.post<PartnerResult>(`${base(id)}/email`, { email }).then((r) => r.data),

  suspend: (id: number, reason: string) =>
    quiet.post<PartnerResult>(`${base(id)}/suspend`, { reason }).then((r) => r.data),

  reactivate: (id: number) => apiClient.post<PartnerResult>(`${base(id)}/reactivate`).then((r) => r.data),

  /** Re-sends the invite, or emails a sign-in link to a partner who lost access. */
  sendAccessLink: (id: number) => apiClient.post<PartnerResult>(`${base(id)}/access-link`).then((r) => r.data),

  // ── Agreement ───────────────────────────────────────────────────────────
  endAgreement: (id: number, data: { ended_on: string; reason: string }) =>
    quiet.post<{ agreement: PartnerAgreement }>(`${base(id)}/agreement/end`, data).then((r) => r.data),

  // ── Contract ────────────────────────────────────────────────────────────
  contracts: (id: number) => apiClient.get<PartnerContract[]>(`${base(id)}/contracts`).then((r) => r.data),

  previewContract: (id: number, startsOn: string | null, leaseMonths: number) =>
    apiClient
      .get<{ starts_on: string; ends_on: string; terms: ContractTerms }>(`${base(id)}/contracts/preview`, {
        params: { lease_months: leaseMonths, ...(startsOn ? { starts_on: startsOn } : {}) },
      })
      .then((r) => r.data),

  sendContract: (id: number, startsOn: string | null, leaseMonths: number) =>
    quiet
      .post<{ contract: PartnerContract }>(`${base(id)}/contracts`, { starts_on: startsOn, lease_months: leaseMonths })
      .then((r) => r.data),

  /** Add-ons: leave leaseMonths out to keep the renewal it had. */
  resendContract: (id: number, contractId: number, startsOn: string | null, leaseMonths?: number | null) =>
    quiet
      .post<{ contract: PartnerContract }>(`${base(id)}/contracts/${contractId}/resend`, {
        starts_on: startsOn,
        ...(leaseMonths !== undefined ? { lease_months: leaseMonths } : {}),
      })
      .then((r) => r.data),

  countersignContract: (id: number, contractId: number, data: ContractSignInput) =>
    quiet
      .post<{ contract: PartnerContract }>(`${base(id)}/contracts/${contractId}/countersign`, data)
      .then((r) => r.data),

  cancelContract: (id: number, contractId: number, reason: string) =>
    quiet
      .post<{ contract: PartnerContract }>(`${base(id)}/contracts/${contractId}/cancel`, { reason })
      .then((r) => r.data),

  uploadPaperContract: (id: number, file: File, startsOn: string | null, leaseMonths: number) => {
    const form = new FormData();
    form.append("file", file);
    form.append("lease_months", String(leaseMonths));
    if (startsOn) form.append("starts_on", startsOn);
    return quiet
      .post<{ contract: PartnerContract }>(`${base(id)}/contracts/paper`, form, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data);
  },

  // ── Wording changes: the partner's suggestions, the agency's answers and own wording ──
  contractChanges: (id: number, contractId: number) =>
    apiClient.get<ClauseChange[]>(`${base(id)}/contracts/${contractId}/changes`).then((r) => r.data),

  contractVersions: (id: number, contractId: number) =>
    apiClient.get<ContractVersion[]>(`${base(id)}/contracts/${contractId}/versions`).then((r) => r.data),

  /** The wording as it will read: the next version, or (signed) after the next add-on. */
  contractWording: (id: number, contractId: number) =>
    apiClient.get<ContractWording>(`${base(id)}/contracts/${contractId}/wording`).then((r) => r.data),

  /** The agency's own wording; with `replaces_id`, its reply to one of the partner's suggestions. */
  addContractChange: (id: number, contractId: number, data: ClauseChangeInput & { replaces_id?: number }) =>
    quiet.post<{ change: ClauseChange }>(`${base(id)}/contracts/${contractId}/changes`, data).then((r) => r.data),

  answerContractChange: (
    id: number,
    contractId: number,
    changeId: number,
    decision: "accept" | "decline",
    answer?: string
  ) =>
    quiet
      .post<{ change: ClauseChange }>(`${base(id)}/contracts/${contractId}/changes/${changeId}/answer`, {
        decision,
        answer: answer || null,
      })
      .then((r) => r.data),

  undoContractChange: (id: number, contractId: number, changeId: number) =>
    quiet
      .post<{ change: ClauseChange }>(`${base(id)}/contracts/${contractId}/changes/${changeId}/undo`)
      .then((r) => r.data),

  // ── Add-ons: new cars and new rates after the contract is signed ─────────
  /** leaseMonths: also renew the lease for that many months. */
  previewAddendum: (id: number, leaseMonths: number | null) =>
    apiClient
      .get<{ starts_on: string; terms: ContractTerms }>(`${base(id)}/addendums/preview`, {
        params: leaseMonths ? { lease_months: leaseMonths } : {},
      })
      .then((r) => r.data),

  sendAddendum: (id: number, leaseMonths: number | null) =>
    quiet
      .post<{ contract: PartnerContract }>(`${base(id)}/addendums`, leaseMonths ? { lease_months: leaseMonths } : {})
      .then((r) => r.data),

  uploadPaperAddendum: (id: number, file: File, leaseMonths: number | null) => {
    const form = new FormData();
    form.append("file", file);
    if (leaseMonths) form.append("lease_months", String(leaseMonths));
    return quiet
      .post<{ contract: PartnerContract }>(`${base(id)}/addendums/paper`, form, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data);
  },

  contractDocumentLink: (id: number, contractId: number) =>
    apiClient
      .get<{ url: string | null }>(`${base(id)}/contracts/${contractId}/document`, { params: { link: 1 } })
      .then((r) => r.data.url),

  contractDocumentFile: (id: number, contractId: number) =>
    apiClient.get<Blob>(`${base(id)}/contracts/${contractId}/document`, { responseType: "blob" }).then((r) => r.data),

  contractPdf: (id: number, contractId: number) =>
    apiClient.get<Blob>(`${base(id)}/contracts/${contractId}/pdf`, { responseType: "blob" }).then((r) => r.data),

  contractTemplate: () => apiClient.get<ContractTemplate>("/partners/contract-template").then((r) => r.data),

  saveContractTemplate: (clauses: TemplateClauseInput[]) =>
    quiet.put<ContractTemplate>("/partners/contract-template", { clauses }).then((r) => r.data),

  resetContractTemplate: () => quiet.delete<ContractTemplate>("/partners/contract-template").then((r) => r.data),

  // ── Cars ────────────────────────────────────────────────────────────────
  assignableVehicles: () => apiClient.get<AssignableVehicle[]>("/partners/vehicles/assignable").then((r) => r.data),

  assignVehicle: (id: number, data: CarRateInput & { vehicle_id: number }) =>
    quiet.post<{ vehicle: AssignedVehicle }>(`${base(id)}/vehicles`, data).then((r) => r.data),

  changeVehicleRate: (id: number, vehicleId: number, data: CarRateInput) =>
    quiet.patch<{ vehicle: AssignedVehicle }>(`${base(id)}/vehicles/${vehicleId}`, data).then((r) => r.data),

  removeVehicle: (id: number, vehicleId: number) =>
    apiClient.delete<{ vehicle_id: number }>(`${base(id)}/vehicles/${vehicleId}`).then((r) => r.data),

  // ── Money (append-only: corrections are reversals) ─────────────────────
  ledger: (id: number, query: LedgerQuery, beforeId?: number) =>
    apiClient
      .get<LedgerEntry[]>(`${base(id)}/ledger`, {
        params: { limit: LEDGER_PAGE_SIZE, ...query, ...(beforeId ? { before_id: beforeId } : {}) },
      })
      .then((r) => r.data),

  ledgerFilters: (id: number) => apiClient.get<LedgerFilterOptions>(`${base(id)}/ledger/filters`).then((r) => r.data),

  recordPayout: (id: number, data: PayoutInput) =>
    quiet.post<MoneyResult>(`${base(id)}/payouts`, data).then((r) => r.data),

  recordDeduction: (id: number, data: DeductionInput) =>
    quiet.post<MoneyResult>(`${base(id)}/deductions`, data).then((r) => r.data),

  reverseEntry: (id: number, entryId: number, reason: string) =>
    quiet.post<MoneyResult>(`${base(id)}/ledger/${entryId}/reverse`, { reason }).then((r) => r.data),

  timeOff: (id: number) => apiClient.get<PartnerTimeOff[]>(`${base(id)}/time-off`).then((r) => r.data),

  approveTimeOff: (id: number, timeOffId: number) =>
    apiClient.post<PartnerTimeOff>(`${base(id)}/time-off/${timeOffId}/approve`, {}).then((r) => r.data),

  declineTimeOff: (id: number, timeOffId: number, note: string) =>
    quiet.post<PartnerTimeOff>(`${base(id)}/time-off/${timeOffId}/decline`, { note }).then((r) => r.data),

  /** Release approved days so the car can be booked again. */
  releaseTimeOff: (id: number, timeOffId: number, note: string) =>
    quiet.post<PartnerTimeOff>(`${base(id)}/time-off/${timeOffId}/cancel`, { note }).then((r) => r.data),

  // ── Cars the partner offers ──
  carOffers: (id: number) => apiClient.get<CarOffer[]>(`${base(id)}/car-submissions`).then((r) => r.data),

  carOfferDocumentLink: (id: number, offerId: number, kind: "insurance" | "inspection" | "service") =>
    apiClient
      .get<{ url: string | null }>(`${base(id)}/car-submissions/${offerId}/documents/${kind}`, { params: { link: 1 } })
      .then((r) => r.data.url),

  carOfferDocumentFile: (id: number, offerId: number, kind: "insurance" | "inspection" | "service") =>
    apiClient
      .get<Blob>(`${base(id)}/car-submissions/${offerId}/documents/${kind}`, { responseType: "blob" })
      .then((r) => r.data),

  approveCarOffer: (id: number, offerId: number, data: CarOfferApproval) =>
    quiet.post<CarOffer>(`${base(id)}/car-submissions/${offerId}/approve`, data).then((r) => r.data),

  requestCarOfferChanges: (id: number, offerId: number, note: string) =>
    quiet.post<CarOffer>(`${base(id)}/car-submissions/${offerId}/request-changes`, { note }).then((r) => r.data),

  declineCarOffer: (id: number, offerId: number, note: string) =>
    quiet.post<CarOffer>(`${base(id)}/car-submissions/${offerId}/decline`, { note }).then((r) => r.data),
};
