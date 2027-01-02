// src/components/companies/CompanyDocumentsCard.tsx
// The documents this company's type needs: view, upload, replace or remove each one.
"use client";

import { useRef, useState } from "react";
import { CheckCircle, FileText, Trash, WarningCircle } from "@phosphor-icons/react";
import { DOCUMENT_ACCEPT } from "@/components/companies/CompanyDocumentPicker";
import PortalCard from "@/components/partner/shared/PortalCard";
import Button from "@/components/ui/Button";
import SecureLightbox from "@/components/ui/SecureLightbox";
import { companiesApi, type Company, type CompanyDocument } from "@/lib/api/companies";
import { getApiErrorMessage } from "@/lib/api-error";
import { formatDay } from "@/lib/format-date";
import toast from "@/lib/notifications";
import { confirmAction } from "@/lib/utils/confirmAction";

interface Props {
  company: Company;
  editable: boolean;
  onChanged: (company: Company) => void;
}

export default function CompanyDocumentsCard({ company, editable, onChanged }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const target = useRef<CompanyDocument | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [viewing, setViewing] = useState<CompanyDocument | null>(null);
  const approved = company.status === "approved";
  const recheckWarning = approved ? " The company then needs approving again." : "";

  const change = async (doc: CompanyDocument, call: () => Promise<Company>, done: string) => {
    setBusy(doc.kind);
    try {
      onChanged(await call());
      toast.success(done);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "That didn't work. Check your connection and try again."));
    } finally {
      setBusy(null);
    }
  };

  const pick = async (doc: CompanyDocument) => {
    if (
      doc.url &&
      approved &&
      !(await confirmAction(`Replace ${doc.label}?${recheckWarning}`, { confirmLabel: "Replace" }))
    )
      return;
    target.current = doc;
    input.current?.click();
  };

  const remove = async (doc: CompanyDocument) => {
    if (!(await confirmAction(`Remove ${doc.label}? The file is deleted.${recheckWarning}`))) return;
    await change(doc, () => companiesApi.removeDocument(company.id, doc.kind), `${doc.label} removed`);
  };

  return (
    <div id="documents" className="scroll-mt-24">
      <PortalCard icon={FileText} title="Documents" description="Private to your agency. Photos or PDFs.">
        <input
          ref={input}
          type="file"
          accept={DOCUMENT_ACCEPT}
          className="hidden"
          aria-label="Choose a document"
          onChange={(e) => {
            const file = e.target.files?.[0];
            const doc = target.current;
            e.target.value = "";
            if (file && doc)
              void change(doc, () => companiesApi.uploadDocument(company.id, doc.kind, file), `${doc.label} uploaded`);
          }}
        />
        {company.documents.length === 0 ? (
          <p className="text-sm text-ink-muted">Add the company type under Details to see which documents it needs.</p>
        ) : (
          <ul className="divide-y divide-surface-border">
            {company.documents.map((doc) => {
              const DocIcon = doc.url ? CheckCircle : WarningCircle;
              return (
                <li key={doc.kind} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3 first:pt-0 last:pb-0">
                  <DocIcon
                    size={22}
                    weight="fill"
                    aria-hidden="true"
                    className={`shrink-0 ${doc.url ? "text-success" : "text-warning"}`}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-ink-primary">{doc.label}</p>
                    <p className="text-xs text-ink-muted">
                      {doc.url ? `Uploaded ${formatDay(doc.uploaded_at)}` : "Not uploaded yet"}
                      {!doc.required && " · not needed for this company type"}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 max-sm:w-full max-sm:pl-8">
                    {doc.url && (
                      <Button variant="secondary" size="sm" onClick={() => setViewing(doc)}>
                        View
                      </Button>
                    )}
                    {editable && doc.required && (
                      <Button
                        variant={doc.url ? "secondary" : "primary"}
                        size="sm"
                        loading={busy === doc.kind}
                        disabled={busy !== null}
                        aria-label={`${doc.url ? "Replace" : "Upload"} ${doc.label}`}
                        onClick={() => void pick(doc)}
                      >
                        {doc.url ? "Replace" : "Upload"}
                      </Button>
                    )}
                    {editable && doc.url && (
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={Trash}
                        disabled={busy !== null}
                        aria-label={`Remove ${doc.label}`}
                        title="Remove"
                        onClick={() => void remove(doc)}
                      />
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </PortalCard>
      <SecureLightbox url={viewing?.url ?? null} title={viewing?.label} onClose={() => setViewing(null)} />
    </div>
  );
}
