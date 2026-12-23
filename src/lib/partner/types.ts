// src/lib/partner/types.ts
// Shapes returned by /api/v1/partner/*. Partners only ever receive data about
// themselves: never client details and never the agency's client price.
import type {
  CarOffer,
  CarOfferStatus,
  CycleStatement,
  RateType,
  TimeOffKind,
  TimeOffStatus,
} from "@/lib/agency-partners/types";

export type { CarOffer, CarOfferStatus, RateType, TimeOffKind, TimeOffStatus };

export interface Partner {
  id: number;
  tenant_id: number;
  full_name: string;
  email: string;
  phone_number: string | null;
  avatar_url: string | null;
  email_verified: boolean;
  last_login_at: string | null;
  password_changed_at?: string | null;
  created_at?: string | null;
}

export interface PartnerTokens {
  access_token: string;
  refresh_token: string;
  token_type: "bearer";
  partner: Partner;
  /** Only after "Remember me": this device skips the code while used at least once every 7 days. */
  device_token?: string | null;
}

/** The password was right; the code emailed to the partner is needed next. */
export interface PartnerCodeChallenge {
  code_required: true;
  challenge: string;
  sent_to: string;
  expires_in_minutes: number;
}

export interface PartnerVerifyCodeInput {
  challenge: string;
  code: string;
  remember: boolean;
  /** At the device limit: forget this device to make room for this one. */
  replace_device_id?: number;
}

/** What a partner may change about themself (payout details are agency-only). */
export interface PartnerContactInput {
  phone_number: string | null;
}

/** Move sign-in to a new email; finished from the link sent to that address. */
export interface PartnerEmailChangeInput {
  email: string;
  current_password: string;
}

export interface PartnerLoginInput {
  email: string;
  password: string;
  device_token?: string;
}

export interface PartnerSetupInput {
  email: string;
  token: string;
  password: string;
}

export interface PartnerResetPasswordInput {
  email: string;
  token: string;
  new_password: string;
}

export interface PartnerChangePasswordInput {
  current_password: string;
  new_password: string;
}

// ── Portal data (backend: app/partners/portal) ─────────────────────────────

export interface PortalAgency {
  name: string;
  phone: string | null;
  email: string | null;
}

export interface PortalAgreement {
  status: "active" | "ended";
  starts_on: string;
  ended_on: string | null;
  payout_day: number | null;
  /** Last day of the lease. Null: open-ended (partnerships from before leases). */
  lease_ends_on: string | null;
}

export interface PortalSummary {
  agency: PortalAgency;
  agreement: PortalAgreement | null;
  statement: CycleStatement | null;
  cars_total: number;
  cars_on_trip: number;
  earned_total: string;
  /** How the partner's current cars are paid, so screens show only what fits. */
  daily_cars: number;
  monthly_cars: number;
  /** Fixed pay of all monthly cars together, per month. */
  monthly_pay: string;
}

export type CarState = "on_trip" | "available" | "in_service" | "not_ready" | "retired";

export interface PortalCar {
  vehicle_id: number;
  make: string;
  model: string;
  year: number;
  plate_number: string;
  state: CarState;
  /** What the partner earns: per trip day, or per month when rate_type is "monthly". */
  daily_rate: string;
  rate_type: RateType;
  /** Monthly cars: what one personal-use day costs (agency price, or 5% of the monthly pay). */
  personal_rate: string | null;
  with_partner_since: string;
  /** Earns once the contract (or an add-on listing it) is signed by both sides. */
  waiting_for_contract: boolean;
  /** A new rate in an add-on waiting for signatures. The car earns daily_rate until then. */
  proposed_daily_rate: string | null;
  proposed_rate_type: RateType | null;
  current_trip: { destination: string | null; started_at: string; due_back_at: string | null } | null;
  earned_this_cycle: string;
  earned_total: string;
  trips_total: number;
}

export type PortalTripStatus = "active" | "completed" | "cancelled";

export interface PortalTrip {
  id: number;
  vehicle_id: number | null;
  /** Null once the car is no longer with the partner. */
  plate_number: string | null;
  car_name: string | null;
  destination: string | null;
  status: PortalTripStatus;
  started_at: string;
  due_back_at: string | null;
  ended_at: string | null;
  ended_early: boolean;
  end_note: string | null;
  rate: string | null;
  /** monthly: the trip earns nothing itself; it's covered by the car's monthly pay. */
  rate_type: RateType;
  days_earned: number;
  earned: string;
}

export interface PortalTripQuery {
  status?: PortalTripStatus;
  vehicle_id?: number;
}

/** Where the agency pays the partner. Read-only; the full account number is never sent. */
export interface PortalPayoutDetails {
  mpesa_phone: string | null;
  bank_name: string | null;
  bank_account_name: string | null;
  bank_account_last4: string | null;
}

export type ServiceStatus = "due" | "soon" | "ok" | "unknown";
export type InsuranceStatus = "missing" | "expired" | "expiring" | "ok";
export type CarDocumentKind = "insurance" | "inspection" | "service";

/** One car, for its owner (GET /partner/cars/{id}). Never the client price. */
export interface PortalCarDetail {
  vehicle_id: number;
  make: string;
  model: string;
  year: number;
  plate_number: string;
  state: CarState;
  /** What the partner earns: per trip day, or per month when rate_type is "monthly". */
  daily_rate: string;
  rate_type: RateType;
  personal_rate: string | null;
  with_partner_since: string;
  waiting_for_contract: boolean;
  proposed_daily_rate: string | null;
  proposed_rate_type: RateType | null;
  /** Set by the agency. */
  body_type: string | null;
  seats: number | null;
  current_mileage: number;
  next_service_km: number | null;
  service_status: ServiceStatus;
  insurance_number: string | null;
  insurance_expiry: string | null;
  insurance_status: InsuranceStatus;
  has_insurance_doc: boolean;
  has_inspection_doc: boolean;
  has_service_doc: boolean;
  features: string[];
}

/** What a partner may change on their own car. */
export interface PortalCarUpdate {
  insurance_number?: string | null;
  /** YYYY-MM-DD */
  insurance_expiry?: string | null;
  next_service_km?: number | null;
  features?: string[];
}

/** A time-off request as the partner sees it. plate_number/car_name are null once the car is no longer theirs. */
export interface PortalTimeOff {
  id: number;
  vehicle_id: number;
  plate_number: string | null;
  car_name: string | null;
  kind: TimeOffKind;
  starts_on: string;
  ends_on: string;
  days: number;
  note: string | null;
  status: TimeOffStatus;
  agency_note: string | null;
  decided_at: string | null;
  created_at: string;
  /** Personal use of a monthly car: what these days cost, taken from pay. Null when free. */
  cost: string | null;
}

export interface TimeOffRequest {
  vehicle_id: number;
  kind: TimeOffKind;
  starts_on: string;
  ends_on: string;
  note?: string;
}

export interface CarOfferStart {
  make: string;
  model: string;
  year: number;
  plate_number: string;
  body_type?: string;
  seats?: number;
  current_mileage?: number;
  next_service_km?: number;
}

export interface CarOfferUpdate {
  make?: string;
  model?: string;
  year?: number;
  plate_number?: string;
  body_type?: string | null;
  seats?: number | null;
  current_mileage?: number | null;
  next_service_km?: number | null;
  rate_type?: RateType | null;
  insurance_number?: string | null;
  /** YYYY-MM-DD */
  insurance_expiry?: string | null;
  features?: string[];
  note?: string | null;
}
