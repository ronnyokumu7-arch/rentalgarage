// src/lib/partner/types.ts
// Shapes returned by /api/v1/partner/*. Partners only ever receive data about
// themselves: never client details and never the agency's client price.
import type { CycleStatement } from "@/lib/agency-partners/types";

export interface Partner {
  id: number;
  tenant_id: number;
  full_name: string;
  email: string;
  phone_number: string | null;
  avatar_url: string | null;
  email_verified: boolean;
  last_login_at: string | null;
}

export interface PartnerTokens {
  access_token: string;
  refresh_token: string;
  token_type: "bearer";
  partner: Partner;
}

export interface PartnerLoginInput {
  email: string;
  password: string;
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
}

export interface PortalSummary {
  agency: PortalAgency;
  agreement: PortalAgreement | null;
  statement: CycleStatement | null;
  cars_total: number;
  cars_on_trip: number;
  earned_total: string;
}

export type CarState = "on_trip" | "available" | "in_service" | "not_ready" | "retired";

export interface PortalCar {
  vehicle_id: number;
  make: string;
  model: string;
  year: number;
  plate_number: string;
  state: CarState;
  /** What the partner earns per day. */
  daily_rate: string;
  with_partner_since: string;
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
