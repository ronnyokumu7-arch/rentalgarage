// src/components/partner/contract/ContractListItem.tsx
// One contract, add-on or notice in the partner's list. Digital ones open in the portal; paper ones open the signed copy.
import Link from "next/link";
import { CaretRight, FilePlus, FileText, Megaphone, Signature } from "@phosphor-icons/react";
import StatusBadge from "@/components/ui/StatusBadge";
import Spinner from "@/components/ui/Spinner";
import { contractDay, DOC_TITLE, PARTNER_CONTRACT_STATUS } from "@/lib/partner-contract/format";
import type { PartnerContract } from "@/lib/partner-contract/types";

interface Props {
  contract: PartnerContract;
  opening: boolean;
  onOpenPaper: (c: PartnerContract) => void;
}

const ROW = "group flex w-full items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-surface-hover";

export default function ContractListItem({ contract, opening, onOpenPaper }: Props) {
  const status = PARTNER_CONTRACT_STATUS[contract.status];
  const paper = contract.method === "paper";
  const notice = contract.kind === "notice";
  const Icon = notice ? Megaphone : paper ? FileText : contract.kind === "addendum" ? FilePlus : Signature;
  const detail = notice
    ? `A car was taken back · ${contractDay(contract.starts_on)}`
    : contract.kind === "addendum"
      ? `Changes ${contract.parent_reference ?? "your contract"} · ${paper ? "signed on paper" : "online"}`
      : `${paper ? "Signed on paper" : "Signed online"} · starts ${contractDay(contract.starts_on)}`;
  const body = (
    <>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-ui bg-primary/10 text-primary">
        <Icon size={20} weight="duotone" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-ink-primary">
          {DOC_TITLE[contract.kind]} {contract.reference}
        </span>
        <span className="block truncate text-xs text-ink-muted">{detail}</span>
      </span>
      {notice ? (
        <StatusBadge label="For your records" tone="neutral" dot={false} />
      ) : (
        <StatusBadge label={status.label} tone={status.tone} dot={false} />
      )}
      {opening ? (
        <Spinner size="sm" />
      ) : (
        <CaretRight size={16} aria-hidden="true" className="shrink-0 text-ink-subtle" />
      )}
    </>
  );

  if (paper) {
    return (
      <button
        type="button"
        className={ROW}
        disabled={opening || !contract.has_document}
        onClick={() => onOpenPaper(contract)}
      >
        {body}
      </button>
    );
  }
  return (
    <Link href={`/partner/contract/${contract.id}`} className={ROW}>
      {body}
    </Link>
  );
}
