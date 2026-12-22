// src/lib/agency-partners/types.ts
// What the agency sees about its partners (mirrors app/partners/agency/schemas.py).
// Money arrives as decimal strings; format with formatCurrency, never parse to add.

export type PartnerAccountStatus = "invited" | "active" | "suspended" | "inactive";
export type AgreementStatus = "active" | "ended";
export type LedgerEntryType = "earning" | "deduction" | "payout";
export type PayoutMethod = "mpesa" | "bank" | "cash" | "other";

export interface AgencyPartner {
  id: number;
  full_name: string;
  email: string;
  phone_number: string | null;
  id_number: string | null;
  mpesa_phone: string | null;
  bank_name: string | null;
  bank_account_number: string | null;
  bank_account_name: string | null;
  email_verified: boolean;
  is_suspended: boolean;
  suspension_reason: string | null;
  last_login_at: string | null;
  invite_expires_at: string | null;
  created_at: string;
  account_status: PartnerAccountStatus;
}

export interface PartnerListItem {
  id: number;
  full_name: string;
  email: string;
  phone_number: string | null;
  account_status: PartnerAccountStatus;
  agreement_status: AgreementStatus | null;
  agreement_starts_on: string | null;
  vehicle_count: number;
  created_at: string;
}

export interface PartnerAgreement {
  id: number;
  status: AgreementStatus;
  starts_on: string;
  ended_on: string | null;
  payout_day: number | null;
  /** Last day of the lease. Null: open-ended (partnerships from before leases). */
  lease_ends_on: string | null;
  document_url: string | null;
  notes: string | null;
  end_reason: string | null;
  activated_at: string;
  ended_at: string | null;
}

export interface AssignedVehicle {
  assignment_id: number;
  vehicle_id: number;
  make: string;
  model: string;
  year: number;
  plate_number: string;
  status: string;
  daily_rate: string;
  assigned_at: string;
  /** Waiting for a signature (the contract, or an add-on once one is signed): earns nothing yet. */
  waiting_for_contract: boolean;
  /** A new partner rate waiting for the partner to sign an add-on. The car earns daily_rate until then. */
  proposed_daily_rate: string | null;
  /** daily_rate is per month when "monthly". */
  rate_type: RateType;
  /** Monthly cars: what a personal-use day costs (the agency's price, or 5% of the monthly pay). */
  personal_rate: string | null;
  /** The agency set its own personal-use price (else 5% of the monthly pay). */
  personal_rate_set: boolean;
  proposed_rate_type: RateType | null;
  proposed_personal_rate: string | null;
}

/** A car's pay terms as the agency sets them. personal_rate only on monthly cars. */
export interface CarRateInput {
  daily_rate: string;
  rate_type: RateType;
  personal_rate?: string;
}

/** daily: earns its rate for every trip day. monthly: a fixed amount every month, worked or not. */
export type RateType = "daily" | "monthly";

export interface CycleStatement {
  cycle_start: string;
  /** The payday: the cycle runs up to, but not including, this date. */
  cycle_end: string;
  brought_forward: string;
  earned: string;
  earned_days: number;
  earning_now: string;
  earning_now_days: number;
  deductions: string;
  payouts: string;
  expected_payout: string;
  trips_without_rate: number[];
  /** The same money split by how it was earned: earned = trip_earned + monthly_earned. */
  trip_earned: string;
  trip_days: number;
  monthly_earned: string;
  /** Today's share of monthly pay, added once the day ends. Part of earning_now. */
  monthly_earning_now: string;
  /** Personal-use charges on monthly cars. Part of deductions. */
  personal_use: string;
}

export interface PartnerDetail {
  partner: AgencyPartner;
  agreement: PartnerAgreement | null;
  vehicles: AssignedVehicle[];
  statement: CycleStatement | null;
}

/** A money entry as both portals see it (the agency's version also says who recorded it). */
export type MoneyEntry = Omit<LedgerEntry, "created_by">;

export interface LedgerEntry {
  id: number;
  entry_type: LedgerEntryType;
  amount: string;
  currency_code: string;
  period_date: string | null;
  vehicle_id: number | null;
  trip_id: number | null;
  day_index: number | null;
  description: string;
  payout_method: PayoutMethod | null;
  payout_reference: string | null;
  reverses_entry_id: number | null;
  reversed: boolean;
  /** Earnings only: where the trip went. */
  trip_destination: string | null;
  created_at: string;
  created_by: number | null;
}

/** A payout cycle: `start` is included, `end` (the payday) is not. */
export interface LedgerCycle {
  start: string;
  end: string;
  current: boolean;
}

export interface LedgerFilterOptions {
  cycles: LedgerCycle[]; // newest first
  vehicles: { id: number; plate_number: string }[];
}

/** Server-side filters for the transactions list. */
export interface LedgerQuery {
  entry_type?: LedgerEntryType;
  vehicle_id?: number;
  period_from?: string;
  period_to?: string;
}

export interface AssignableVehicle {
  id: number;
  make: string;
  model: string;
  year: number;
  plate_number: string;
}

// ── Requests ───────────────────────────────────────────────────────────────

export interface PartnerInviteInput {
  full_name: string;
  email: string;
  phone_number?: string;
}

export interface PartnerUpdateInput {
  full_name?: string;
  phone_number?: string | null;
  id_number?: string | null;
  mpesa_phone?: string | null;
  bank_name?: string | null;
  bank_account_number?: string | null;
  bank_account_name?: string | null;
}

export interface PayoutInput {
  amount: string;
  method: PayoutMethod;
  reference?: string;
  note?: string;
}

export interface DeductionInput {
  amount: string;
  reason: string;
  vehicle_id?: number;
}

// ── Responses (the backend puts data next to title/message) ───────────────

export interface PartnerResult {
  partner: AgencyPartner;
  /** Only for partners who never finished setup; never for accounts in use. */
  invite_link?: string;
}

export interface MoneyResult {
  entry: LedgerEntry;
  statement: CycleStatement | null;
}

// ── Time off: days a partner's car is kept free ─────────────────────────────
export type TimeOffKind = "personal" | "service";
export type TimeOffStatus = "pending" | "approved" | "declined" | "cancelled";

/** A request as the agency sees it. plate_number/car_name are null if the car has left the agency. */
export interface PartnerTimeOff {
  id: number;
  vehicle_id: number;
  plate_number: string | null;
  car_name: string | null;
  kind: TimeOffKind;
  starts_on: string;
  ends_on: string;
  days: number;
  partner_note: string | null;
  status: TimeOffStatus;
  agency_note: string | null;
  decided_at: string | null;
  created_at: string;
  /** Pending only: a live booking on those days, which blocks approval. */
  clashing_booking: string | null;
  /** Personal use of a monthly car: what these days cost the partner (taken from their pay). */
  cost: string | null;
}

// ── Cars partners offer to the agency ───────────────────────────────────────
export type CarOfferStatus = "draft" | "submitted" | "changes_requested" | "approved" | "declined" | "withdrawn";

/** The same shape on both sides. The client price is never part of it. */
export interface CarOffer {
  id: number;
  status: CarOfferStatus;
  make: string;
  model: string;
  year: number;
  plate_number: string;
  car_name: string | null;
  current_mileage: number | null;
  insurance_number: string | null;
  /** YYYY-MM-DD */
  insurance_expiry: string | null;
  has_insurance_doc: boolean;
  has_inspection_doc: boolean;
  /** Optional third document: the latest service record. */
  has_service_doc: boolean;
  next_service_km: number | null;
  /** One of BODY_TYPES (src/lib/fleet/body-types.ts). */
  body_type: string | null;
  seats: number | null;
  /** How the partner wants to be paid. Null until they choose. */
  rate_type: RateType | null;
  features: string[];
  partner_note: string | null;
  agency_note: string | null;
  /** What's still needed before it can be sent (draft / changes requested only). */
  missing: string[];
  submitted_at: string | null;
  decided_at: string | null;
  created_at: string;
  vehicle_id: number | null;
}

export interface CarOfferApproval {
  /** Per day or per month, as the partner chose in the offer. */
  partner_daily_rate: string;
  /** Monthly cars: personal-use price per day (empty = 5% of the monthly pay). */
  personal_rate?: string;
  client_daily_rate: string;
  current_mileage?: number;
  note?: string;
}
