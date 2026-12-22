// src/lib/partner-contract/types.ts
// Partner contracts, shared by the agency dashboard and the partner portal
// (backend: app/partners/contracts.py). Never holds client details or client prices.

export type ContractStatus = "sent" | "changes_requested" | "partner_signed" | "signed" | "cancelled";
export type ContractMethod = "digital" | "paper";
/** contract: the partnership itself. addendum: new cars or new rates after signing. notice: a car taken back. */
export type ContractKind = "contract" | "addendum" | "notice";

export type ContractRateType = "daily" | "monthly";

export interface ContractCar {
  plate: string;
  name: string;
  /** The PARTNER's rate (per day, or per month when rate_type is "monthly"), as a decimal string. */
  daily_rate: string;
  /** Missing on contracts from before monthly rates: daily. */
  rate_type?: ContractRateType;
  /** Monthly cars: what one personal-use day costs. */
  personal_rate?: string | null;
}

export interface ContractRateChange {
  plate: string;
  name: string;
  old_rate: string;
  new_rate: string;
  old_rate_type?: ContractRateType;
  new_rate_type?: ContractRateType;
  old_personal_rate?: string | null;
  new_personal_rate?: string | null;
}

/** An add-on that renews the lease. */
export interface ContractRenewal {
  lease_months: number;
  /** The lease's last day before this renewal. */
  old_ends_on: string;
  starts_on: string;
  ends_on: string;
}

/** One section of the wording. `ref` finds it for suggested changes (missing on older contracts). */
export interface ContractClause {
  ref?: string;
  title: string;
  content: string;
}

export type ClauseChangeAction = "edit" | "add" | "remove";

/** A wording change as an add-on lists it, old next to new. */
export interface ClauseChangeEntry {
  change_id: number;
  action: ClauseChangeAction;
  clause_ref: string | null;
  old_title: string | null;
  old_content: string | null;
  new_title: string | null;
  new_content: string | null;
}

/** The exact wording both sides read and sign, frozen when the contract is sent. */
export interface ContractTerms {
  version: number;
  kind?: ContractKind;
  title: string;
  /** Add-ons and notices: the contract they change. */
  parent_reference?: string;
  agency: { name: string; address: string | null; phone: string | null; email: string | null };
  partner: { name: string; email: string | null; phone: string | null; id_number: string | null };
  starts_on: string;
  /** Contracts only. */
  payday?: string;
  /** Contracts from lease periods on: how long it lasts, and its last day. */
  lease_months?: number;
  ends_on?: string;
  /** Add-ons that renew the lease. */
  renewal?: ContractRenewal | null;
  /** Contracts: every car. Add-ons: cars joining. */
  cars: ContractCar[];
  rate_changes?: ContractRateChange[];
  removed_cars?: ContractCar[];
  /** Add-ons: wording changes to the signed contract. */
  clause_changes?: ClauseChangeEntry[];
  clauses: ContractClause[];
}

export interface PartnerContract {
  id: number;
  reference: string;
  kind: ContractKind;
  parent_reference: string | null;
  method: ContractMethod;
  status: ContractStatus;
  /** 1 when first sent, +1 each time the agency sends it again. */
  version: number;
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
  /** A contract carries this clause only when it has cars paid this way ("all": always). */
  applies_to: "all" | "daily" | "monthly";
}

export interface ContractTemplate {
  customised: boolean;
  clauses: TemplateClause[];
  defaults: TemplateClause[];
}

export type TemplateClauseInput = Pick<TemplateClause, "key" | "title" | "content" | "is_active">;

export type ClauseChangeStatus = "open" | "accepted" | "declined" | "countered" | "withdrawn";

/** A suggested change to a contract's wording (backend: app/partners/clause_changes.py). */
export interface ClauseChange {
  id: number;
  contract_id: number;
  contract_reference: string;
  proposed_by: "partner" | "agency";
  action: ClauseChangeAction;
  clause_ref: string | null;
  old_title: string | null;
  old_content: string | null;
  new_title: string | null;
  new_content: string | null;
  reason: string | null;
  /** The contract version it was suggested on. */
  round: number;
  status: ClauseChangeStatus;
  /** The agency's reason (declined) or note (replied with its own wording). */
  answer: string | null;
  answered_at: string | null;
  /** Replied with own wording: the agency's change. */
  replaced_by_id: number | null;
  /** Before signing: the version that carried it. */
  applied_version: number | null;
  /** After signing: the signed add-on that carried it. */
  applied_in_reference: string | null;
  /** After signing: accepted, waiting for the next add-on. */
  waiting_for_addendum: boolean;
  created_at: string;
}

export interface ClauseChangeInput {
  action: ClauseChangeAction;
  clause_ref?: string | null;
  title?: string;
  content?: string;
  reason?: string;
}

export interface ContractVersion {
  version: number;
  terms: ContractTerms;
  sent_at: string | null;
}

/** The sections as they read now, each with its ref. */
export interface ContractWording {
  clauses: Required<ContractClause>[];
  /** Partner, signed contract: a signed add-on changed it. */
  changed_since_signing?: boolean;
  /** Agency: the version these clauses become, and whether the contract is signed. */
  version?: number;
  signed?: boolean;
}
