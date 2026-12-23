// src/components/partner/car/DocumentsCard.tsx
// The two documents a partner keeps on file: insurance and inspection report. No logbooks.
"use client";

import { useRef } from "react";
import { ArrowSquareOut, CheckCircle, FileText, Files, UploadSimple, WarningCircle } from "@phosphor-icons/react";
import Spinner from "@/components/ui/Spinner";
import PortalCard from "@/components/partner/shared/PortalCard";
import { CAR_DOCUMENT_TYPES, DOCUMENT_NAME } from "@/hooks/partner/portal/useCarCare";
import type { CarDocumentKind } from "@/lib/partner/types";

const HINT: Record<CarDocumentKind, string> = {
  insurance: "Your current insurance certificate.",
  inspection: "The latest inspection report for the car.",
  service: "The latest service tag or garage invoice: what was done, and when the next service is due.",
};

/** Not required. Shown as optional rather than missing. */
const OPTIONAL: ReadonlySet<CarDocumentKind> = new Set(["service"]);

interface Props {
  car: { has_insurance_doc: boolean; has_inspection_doc: boolean; has_service_doc: boolean };
  /** Show and open only (e.g. while the agency is reviewing). */
  readOnly?: boolean;
  description?: string;
  uploading: CarDocumentKind | null;
  opening: CarDocumentKind | null;
  onUpload: (kind: CarDocumentKind, file: File) => void;
  onOpen: (kind: CarDocumentKind) => void;
}

function DocumentRow({
  kind,
  has,
  readOnly,
  uploading,
  opening,
  onUpload,
  onOpen,
}: {
  kind: CarDocumentKind;
  readOnly: boolean;
  has: boolean;
  uploading: boolean;
  opening: boolean;
  onUpload: (file: File) => void;
  onOpen: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <li className="flex flex-col gap-4 py-5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-ui bg-surface-sunken text-ink-muted">
          <FileText size={22} weight="duotone" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <p className="font-semibold text-ink-primary">{DOCUMENT_NAME[kind]}</p>
          <p className="mt-0.5 text-sm text-ink-muted">{HINT[kind]}</p>
          {has ? (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-success-text">
              <CheckCircle size={14} weight="fill" aria-hidden="true" />
              On file
            </p>
          ) : OPTIONAL.has(kind) ? (
            <p className="mt-1.5 text-xs font-semibold text-ink-subtle">Optional</p>
          ) : (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-warning-text">
              <WarningCircle size={14} weight="fill" aria-hidden="true" />
              Not uploaded yet
            </p>
          )}
        </div>
      </div>
      <div className="flex shrink-0 gap-2">
        {has && (
          <button
            type="button"
            onClick={onOpen}
            disabled={opening}
            className="btn-outline inline-flex items-center gap-2 rounded-ui px-4 py-2 text-sm font-semibold disabled:opacity-50"
          >
            {opening ? <Spinner size="sm" /> : <ArrowSquareOut size={16} weight="bold" aria-hidden="true" />}
            View
          </button>
        )}
        {!readOnly && (
          <button
            type="button"
            onClick={() => input.current?.click()}
            disabled={uploading}
            className={`${has || OPTIONAL.has(kind) ? "btn-outline" : "btn-primary"} inline-flex items-center gap-2 rounded-ui px-4 py-2 text-sm font-semibold disabled:opacity-50`}
          >
            {uploading ? <Spinner size="sm" /> : <UploadSimple size={16} weight="bold" aria-hidden="true" />}
            {uploading ? "Uploading..." : has ? "Replace" : "Upload"}
          </button>
        )}
        <input
          ref={input}
          type="file"
          accept={CAR_DOCUMENT_TYPES}
          className="hidden"
          aria-label={`Upload ${DOCUMENT_NAME[kind].toLowerCase()}`}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) onUpload(file);
          }}
        />
      </div>
    </li>
  );
}

export default function DocumentsCard({
  car,
  readOnly = false,
  description,
  uploading,
  opening,
  onUpload,
  onOpen,
}: Props) {
  return (
    <PortalCard
      icon={Files}
      title="Documents"
      description={description ?? "PDF or a clear photo, up to 10 MB. Your agency sees the latest copy."}
    >
      <ul className="divide-y divide-surface-border">
        {(["insurance", "inspection", "service"] as const).map((kind) => (
          <DocumentRow
            key={kind}
            kind={kind}
            has={car[`has_${kind}_doc`]}
            readOnly={readOnly}
            uploading={uploading === kind}
            opening={opening === kind}
            onUpload={(file) => onUpload(kind, file)}
            onOpen={() => onOpen(kind)}
          />
        ))}
      </ul>
    </PortalCard>
  );
}
