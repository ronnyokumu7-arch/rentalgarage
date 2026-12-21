// src/lib/partner-contract/format.ts
// How a contract's status reads, for the agency and for the partner.
import type { BadgeVariant } from "@/components/ui/Badge";
import type { ContractStatus, PartnerContract } from "./types";

type Label = { label: string; variant: BadgeVariant };

export const AGENCY_CONTRACT_STATUS: Record<ContractStatus, Label> = {
  sent: { label: "Waiting for partner", variant: "warning" },
  changes_requested: { label: "Changes asked for", variant: "warning" },
  partner_signed: { label: "Ready to countersign", variant: "info" },
  signed: { label: "Signed", variant: "success" },
  cancelled: { label: "Cancelled", variant: "neutral" },
};

export const PARTNER_CONTRACT_STATUS: Record<ContractStatus, Label> = {
  sent: { label: "Ready to sign", variant: "warning" },
  changes_requested: { label: "Changes asked for", variant: "info" },
  partner_signed: { label: "Waiting for agency", variant: "info" },
  signed: { label: "Signed", variant: "success" },
  cancelled: { label: "Cancelled", variant: "neutral" },
};

export const isOpenContract = (c: PartnerContract) =>
  c.status === "sent" || c.status === "changes_requested" || c.status === "partner_signed";

/** The open contract if there is one, else the newest signed one. */
export function currentContract(contracts: PartnerContract[]): PartnerContract | null {
  return contracts.find(isOpenContract) ?? contracts.find((c) => c.status === "signed") ?? null;
}

export const contractMoney = (rate: string) =>
  `KES ${Number(rate).toLocaleString("en-KE", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

export function contractDay(day: string | null | undefined): string {
  if (!day) return "—";
  const [y, m, d] = day.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

export function contractMoment(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-KE", {
    day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Nairobi",
  });
}
