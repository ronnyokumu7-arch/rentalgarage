// src/components/agency-partners/detail/AgreementCard.tsx
// The partnership: not yet signed, live (with payday and signed copy), or ended.
"use client";

import { useRef } from "react";
import { CalendarCheck, FileArrowUp, FilePdf, Handshake } from "@phosphor-icons/react";
import Badge from "@/components/ui/Badge";
import EmptyState from "@/components/ui/EmptyState";
import InfoGrid from "@/components/ui/InfoGrid";
import SectionCard from "@/components/ui/SectionCard";
import { AGREEMENT_FILE_TYPES, useAgreementDocument } from "@/hooks/agency-partners/useAgreementDocument";
import type { PartnerDialogs } from "@/hooks/agency-partners/usePartnerDialogs";
import { formatDay, paydayText } from "@/lib/agency-partners/format";
import type { PartnerAgreement } from "@/lib/agency-partners/types";

interface AgreementCardProps {
  partnerId: number;
  agreement: PartnerAgreement | null;
  dialogs: PartnerDialogs;
}

function DocumentRow({ partnerId, documentUrl }: { partnerId: number; documentUrl: string | null }) {
  const input = useRef<HTMLInputElement>(null);
  const doc = useAgreementDocument(partnerId);
  return (
    <div className="flex flex-wrap items-center gap-2">
      {documentUrl && (
        <button
          type="button"
          onClick={() => doc.open(documentUrl)}
          disabled={doc.opening}
          className="btn-outline rounded-lg px-3 py-1.5 text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50"
        >
          <FilePdf size={14} aria-hidden="true" />
          {doc.opening ? "Opening…" : "View signed copy"}
        </button>
      )}
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={doc.uploading}
        className="btn-ghost rounded-lg px-3 py-1.5 text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50"
      >
        <FileArrowUp size={14} aria-hidden="true" />
        {doc.uploading ? "Uploading…" : documentUrl ? "Replace" : "Attach signed copy"}
      </button>
      <input
        ref={input}
        type="file"
        accept={AGREEMENT_FILE_TYPES}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) doc.upload(file);
        }}
      />
    </div>
  );
}

export default function AgreementCard({ partnerId, agreement, dialogs }: AgreementCardProps) {
  const activate = (
    <button
      type="button"
      onClick={() => dialogs.open({ kind: "activate" })}
      className="btn-primary rounded-lg px-4 py-2 text-sm font-semibold"
    >
      {agreement ? "Start a new agreement" : "Activate agreement"}
    </button>
  );

  if (!agreement) {
    return (
      <SectionCard title="Agreement" icon={Handshake}>
        <EmptyState
          compact
          icon={Handshake}
          title="No agreement yet"
          description="Activate the agreement once it's signed. Its start date sets the partner's monthly payday, and you can then assign their cars."
          action={activate}
        />
      </SectionCard>
    );
  }

  const live = agreement.status === "active";
  return (
    <SectionCard
      title="Agreement"
      icon={Handshake}
      actions={
        <Badge variant={live ? "success" : "neutral"} dot>
          {live ? "Active" : "Ended"}
        </Badge>
      }
    >
      <div className="space-y-4">
        <InfoGrid
          columns={1}
          compact
          items={[
            { label: "Started", value: formatDay(agreement.starts_on), icon: CalendarCheck },
            live
              ? { label: "Payday", value: paydayText(agreement.starts_on, agreement.payout_day) }
              : { label: "Ended", value: formatDay(agreement.ended_on) },
            ...(!live && agreement.end_reason ? [{ label: "Why it ended", value: agreement.end_reason }] : []),
            ...(agreement.notes ? [{ label: "Notes", value: agreement.notes }] : []),
          ]}
        />
        <DocumentRow partnerId={partnerId} documentUrl={agreement.document_url} />
        <div className="border-t border-surface-border pt-4">
          {live ? (
            <button
              type="button"
              onClick={() => dialogs.open({ kind: "end" })}
              className="btn-ghost rounded-lg px-3 py-1.5 text-xs font-semibold text-danger"
            >
              End agreement
            </button>
          ) : (
            activate
          )}
        </div>
      </div>
    </SectionCard>
  );
}
