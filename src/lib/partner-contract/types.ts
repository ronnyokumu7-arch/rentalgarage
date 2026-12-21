// src/lib/partner-contract/types.ts
// Partner contracts, shared by the agency dashboard and the partner portal
// (backend: app/partners/contracts.py). Never holds client details or client prices.

export type ContractStatus = "sent" | "changes_requested" | "partner_signed" | "signed" | "cancelled";
export type ContractMethod = "digital" | "paper";

export interface ContractCar {
  plate: string;
  name: string;
  /** The PARTNER's daily rate, as a decimal string. */
  daily_rate: string;
}

/** The exact wording both sides read and sign, frozen when the contract is sent. */
export interface ContractTerms {
  version: number;
  title: string;
  agency: { name: string; address: string | null; phone: string | null; email: string | null };
  partner: { name: string; email: string | null; phone: string | null; id_number: string | null };
  starts_on: string;
  payday: string;
  cars: ContractCar[];
  clauses: { title: string; content: string }[];
}

export interface PartnerContract {
  id: number;
  reference: string;
  method: ContractMethod;
  status: ContractStatus;
  starts_on: string;
  terms: ContractTerms | null;
  fingerprint: string | null;
  has_document: boolean;
  sent_at: string | null;
  partner_note: string | null;
  changes_requested_at: string | null;
  partner_signed_at: string | null;
  partner_signer_name: string | null;
  agency_signed_at: string | null;
  agency_signer_name: string | null;
  cancelled_at: string | null;
  cancel_reason: string | null;
  created_at: string;
}

export interface ContractSignInput {
  signer_name: string;
  /** PNG data URL from the signature pad. */
  signature: string;
  agree: boolean;
}

export interface TemplateClause {
  key: string | null;
  title: string;
  content: string;
  is_active: boolean;
  is_default_wording: boolean;
}

export interface ContractTemplate {
  customised: boolean;
  clauses: TemplateClause[];
  defaults: TemplateClause[];
}

export type TemplateClauseInput = Pick<TemplateClause, "key" | "title" | "content" | "is_active">;
