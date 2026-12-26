// src/lib/agency-partners/readiness.ts
// "Partnership ready": what has to be in place before a partner's cars earn and get paid.
import type { ProtectionItem, ProtectionLevel } from "@/hooks/my-profile/useAccountProtection";
import type { ClientReadiness } from "@/lib/client-profile/readiness";
import { formatDay } from "@/lib/agency-partners/format";
import type { PartnerDetail } from "@/lib/agency-partners/types";
import { isOpenContract, signedContract } from "@/lib/partner-contract/format";
import type { PartnerContract } from "@/lib/partner-contract/types";
import { displayPhone } from "@/lib/phone";

export function partnerReadiness(detail: PartnerDetail, contracts: PartnerContract[]): ClientReadiness {
  const { partner, agreement, vehicles } = detail;
  const signed = signedContract(contracts);
  const open = contracts.find(isOpenContract);
  const payout = Boolean(partner.mpesa_phone?.trim() || partner.bank_account_number?.trim());

  const items: ProtectionItem[] = [
    partner.account_status === "active"
      ? {
          key: "account",
          label: "Portal account set up",
          detail: "They can sign in and follow their cars and earnings.",
          done: true,
        }
      : partner.account_status === "invited"
        ? {
            key: "account",
            label: "Invite not accepted yet",
            detail: "They haven't set up their partner account.",
            done: false,
            fixHref: "#partner-actions",
            fixLabel: "Re-send the invite",
          }
        : {
            key: "account",
            label: partner.is_suspended ? "Account suspended" : "No portal access",
            detail: partner.is_suspended
              ? "They can't sign in until you reactivate them."
              : "Send them a new sign-in link.",
            done: false,
            fixHref: "#partner-actions",
            fixLabel: "Open actions",
          },
    payout
      ? {
          key: "payout",
          label: "Payout details on file",
          detail: partner.mpesa_phone ? `M-Pesa ${displayPhone(partner.mpesa_phone)}.` : "Bank account added.",
          done: true,
        }
      : {
          key: "payout",
          label: "No payout details",
          detail: "Add their M-Pesa number or bank account so you can pay them.",
          done: false,
          fixHref: "#partner-details",
          fixLabel: "Add payout details",
        },
    agreement?.status === "active"
      ? { key: "agreement", label: "Agreement active", detail: `Since ${formatDay(agreement.starts_on)}.`, done: true }
      : {
          key: "agreement",
          label: agreement ? "Agreement ended" : "No agreement yet",
          detail: "Payout cycles start once an agreement is active.",
          done: false,
          fixHref: "#partner-agreement",
          fixLabel: "Open the agreement",
        },
    signed
      ? { key: "contract", label: "Contract signed", detail: `${signed.reference}, signed by both sides.`, done: true }
      : {
          key: "contract",
          label: open ? "Contract waiting for signatures" : "No signed contract",
          detail: open ? "Cars earn once both sides sign." : "Prepare a contract for their cars and rates.",
          done: false,
          fixHref: "#partner-contract",
          fixLabel: "Open the contract",
        },
    vehicles.length
      ? {
          key: "cars",
          label: `${vehicles.length} car${vehicles.length === 1 ? "" : "s"} assigned`,
          detail: "Their cars are on your fleet.",
          done: true,
        }
      : {
          key: "cars",
          label: "No cars yet",
          detail: "Assign one of your cars or accept a car they offer.",
          done: false,
          fixHref: "#partner-cars",
          fixLabel: "Go to cars",
        },
  ];
  const score = items.filter((i) => i.done).length;
  const total = items.length;
  const level: ProtectionLevel = score === total ? "strong" : score >= total - 1 ? "good" : "attention";
  return { items, score, total, level, ready: true };
}
