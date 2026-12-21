// src/components/partner/contract/ContractListItem.tsx
// One contract in the partner's list. Digital ones open in the portal; paper ones open the signed copy.
import Link from "next/link";
import { CaretRight, FileText, Signature } from "@phosphor-icons/react";
import Badge from "@/components/ui/Badge";
import Spinner from "@/components/ui/Spinner";
import { contractDay, PARTNER_CONTRACT_STATUS } from "@/lib/partner-contract/format";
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
  const body = (
    <>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
        {paper ? <FileText size={20} weight="duotone" aria-hidden="true" /> : <Signature size={20} weight="duotone" aria-hidden="true" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-ink-primary">{contract.reference}</span>
        <span className="block text-xs text-ink-muted">
          {paper ? "Signed on paper" : "Signed online"} · starts {contractDay(contract.starts_on)}
        </span>
      </span>
      <Badge variant={status.variant}>{status.label}</Badge>
      {opening ? <Spinner size="sm" /> : <CaretRight size={16} aria-hidden="true" className="shrink-0 text-ink-subtle" />}
    </>
  );

  if (paper) {
    return (
      <button type="button" className={ROW} disabled={opening || !contract.has_document} onClick={() => onOpenPaper(contract)}>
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
