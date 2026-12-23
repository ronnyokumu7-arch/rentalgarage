// src/lib/partner-contract/format.ts
// How a contract's status reads, for the agency and for the partner.
import type { StatusTone } from "@/lib/status";
import type { ContractStatus, PartnerContract } from "./types";

type Label = { label: string; tone: StatusTone };

export const AGENCY_CONTRACT_STATUS: Record<ContractStatus, Label> = {
  sent: { label: "Waiting for partner", tone: "warning" },
  changes_requested: { label: "Changes asked for", tone: "warning" },
  partner_signed: { label: "Ready to countersign", tone: "info" },
  signed: { label: "Signed", tone: "success" },
  cancelled: { label: "Cancelled", tone: "neutral" },
};

export const PARTNER_CONTRACT_STATUS: Record<ContractStatus, Label> = {
  sent: { label: "Ready to sign", tone: "warning" },
  changes_requested: { label: "Changes asked for", tone: "info" },
  partner_signed: { label: "Waiting for agency", tone: "info" },
  signed: { label: "Signed", tone: "success" },
  cancelled: { label: "Cancelled", tone: "neutral" },
};

export const isOpenContract = (c: PartnerContract) =>
  c.status === "sent" || c.status === "changes_requested" || c.status === "partner_signed";

/** The open contract or add-on if there is one, else the newest signed contract. */
export function currentContract(contracts: PartnerContract[]): PartnerContract | null {
  return (
    contracts.find(isOpenContract) ?? contracts.find((c) => c.kind === "contract" && c.status === "signed") ?? null
  );
}

/** The newest signed contract (not an add-on or notice). */
export const signedContract = (contracts: PartnerContract[]) =>
  contracts.find((c) => c.kind === "contract" && c.status === "signed") ?? null;

/** What to call the document in a sentence: contract, add-on or notice. */
export const docName = (c: Pick<PartnerContract, "kind">) =>
  c.kind === "addendum" ? "add-on" : c.kind === "notice" ? "notice" : "contract";

export const DOC_TITLE: Record<PartnerContract["kind"], string> = {
  contract: "Contract",
  addendum: "Add-on",
  notice: "Notice",
};

export const contractMoney = (rate: string) =>
  `KES ${Number(rate).toLocaleString("en-KE", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

export function contractDay(day: string | null | undefined): string {
  if (!day) return "—";
  const [y, m, d] = day.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-KE", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function contractMoment(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-KE", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Nairobi",
  });
}
