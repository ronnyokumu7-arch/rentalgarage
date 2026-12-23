// src/components/agency-partners/detail/ContractHistory.tsx
// Add-ons and notices on record for the partner's signed contract, newest first.
"use client";

import Link from "next/link";
import { CaretRight, FilePlus, FileText, Megaphone } from "@phosphor-icons/react";
import Spinner from "@/components/ui/Spinner";
import { partnerPath } from "@/lib/agency-partners/format";
import { contractDay, DOC_TITLE } from "@/lib/partner-contract/format";
import type { PartnerContract } from "@/lib/partner-contract/types";

interface Props {
  partnerId: number;
  documents: PartnerContract[];
  isOpening: (c: PartnerContract) => boolean;
  onOpenPaper: (c: PartnerContract) => void;
}

const ROW =
  "group flex w-full items-center gap-3 py-2.5 text-left transition-colors hover:text-primary disabled:opacity-60";

function Row({ doc, opening }: { doc: PartnerContract; opening: boolean }) {
  const Icon = doc.kind === "notice" ? Megaphone : doc.method === "paper" ? FileText : FilePlus;
  return (
    <>
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-ui bg-surface-hover text-ink-subtle group-hover:text-primary">
        <Icon size={16} weight="duotone" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-ink-primary">
          {DOC_TITLE[doc.kind]} {doc.reference}
        </span>
        <span className="block text-xs text-ink-muted">
          {doc.kind === "notice" ? "Car taken back" : doc.method === "paper" ? "Signed on paper" : "Signed online"} ·{" "}
          {contractDay(doc.agency_signed_at ?? doc.created_at)}
        </span>
      </span>
      {opening ? (
        <Spinner size="sm" />
      ) : (
        <CaretRight size={14} aria-hidden="true" className="shrink-0 text-ink-subtle" />
      )}
    </>
  );
}

export default function ContractHistory({ partnerId, documents, isOpening, onOpenPaper }: Props) {
  if (documents.length === 0) return null;
  return (
    <div className="border-t border-surface-border pt-3">
      <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">Add-ons and notices</p>
      <ul className="divide-y divide-surface-border">
        {documents.map((doc) => (
          <li key={doc.id}>
            {doc.method === "paper" ? (
              <button
                type="button"
                className={ROW}
                disabled={isOpening(doc) || !doc.has_document}
                onClick={() => onOpenPaper(doc)}
              >
                <Row doc={doc} opening={isOpening(doc)} />
              </button>
            ) : (
              <Link href={`${partnerPath(partnerId)}/contract/${doc.id}`} className={ROW}>
                <Row doc={doc} opening={false} />
              </Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
