// src/components/companies/CompanyDocumentPicker.tsx
// Add Company: choose the documents this company type needs. They upload once the company is saved.
"use client";

import { CheckCircle, FileText, X } from "@phosphor-icons/react";
import type { CompanyTypeOption } from "@/lib/api/companies";

export const DOCUMENT_ACCEPT = "image/*,application/pdf";

interface Props {
  type: CompanyTypeOption | undefined;
  files: Record<string, File>;
  onChange: (files: Record<string, File>) => void;
}

export default function CompanyDocumentPicker({ type, files, onChange }: Props) {
  if (!type) {
    return <p className="text-sm text-ink-muted">Choose the company type above to see which documents it needs.</p>;
  }
  return (
    <ul className="divide-y divide-surface-border rounded-ui border border-surface-border">
      {type.documents.map(({ kind, label }) => {
        const file = files[kind];
        const DocIcon = file ? CheckCircle : FileText;
        return (
          <li key={kind} className="flex items-center gap-3 px-3 py-2.5">
            <DocIcon
              size={20}
              weight={file ? "fill" : "regular"}
              aria-hidden="true"
              className={`shrink-0 ${file ? "text-success" : "text-ink-subtle"}`}
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink-primary">{label}</p>
              <p className="truncate text-xs text-ink-muted">{file ? file.name : "Photo or PDF"}</p>
            </div>
            {file && (
              <button
                type="button"
                aria-label={`Remove ${label}`}
                onClick={() => {
                  const rest = { ...files };
                  delete rest[kind];
                  onChange(rest);
                }}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-ui text-ink-muted transition-colors hover:bg-surface-hover hover:text-danger-text"
              >
                <X size={16} weight="bold" aria-hidden="true" />
              </button>
            )}
            <label className="relative inline-flex h-8 shrink-0 cursor-pointer items-center rounded-ui border border-surface-border bg-surface px-3 text-xs font-semibold text-ink-secondary transition-colors focus-within:ring-2 focus-within:ring-primary/30 hover:bg-surface-hover hover:text-primary">
              {file ? "Change" : "Choose"}
              <input
                type="file"
                accept={DOCUMENT_ACCEPT}
                aria-label={`Choose ${label}`}
                className="sr-only"
                onChange={(e) => {
                  const picked = e.target.files?.[0];
                  if (picked) onChange({ ...files, [kind]: picked });
                  e.target.value = "";
                }}
              />
            </label>
          </li>
        );
      })}
    </ul>
  );
}
