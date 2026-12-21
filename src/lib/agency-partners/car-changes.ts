// src/lib/agency-partners/car-changes.ts
// When the agency may add, re-rate or take back a partner's cars, and why not when it can't.
import type { AgencyPartner } from "./types";
import { docName } from "@/lib/partner-contract/format";
import type { PartnerContract } from "@/lib/partner-contract/types";

/** Why the partner's cars can't change right now, or null when they can. Mirrors the server's rules. */
export function carChangeBlock(partner: AgencyPartner, contract: PartnerContract | null): string | null {
  if (partner.account_status === "suspended" || partner.account_status === "inactive") {
    return "Reactivate this partner's account first.";
  }
  if (contract && (contract.status === "sent" || contract.status === "partner_signed")) {
    return `${contract.reference} is out for signature and lists these cars. Cancel that ${docName(contract)} to change cars or rates.`;
  }
  return null;
}
