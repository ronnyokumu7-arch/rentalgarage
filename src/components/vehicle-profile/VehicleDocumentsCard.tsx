// src/components/vehicle-profile/VehicleDocumentsCard.tsx
// Insurance, inspection report and service record: what's on file, when it runs out, view or replace.
"use client";

import { useRef, useState } from "react";
import { CheckCircle, CircleNotch, Eye, FileText, UploadSimple, WarningCircle } from "@phosphor-icons/react";
import { format } from "date-fns";
import PortalCard from "@/components/partner/shared/PortalCard";
import SecureLightbox from "@/components/ui/SecureLightbox";
import toast from "@/lib/notifications";
import { getApiErrorMessage } from "@/lib/api-error";
import { vehicleProfileApi, type VehicleDocumentKind } from "@/lib/api/vehicleProfile";
import { INSURANCE_WARNING_DAYS, daysUntil } from "@/lib/vehicle-profile/readiness";
import StatusBadge from "@/components/ui/StatusBadge";
import type { StatusTone } from "@/lib/status";
import type { Vehicle } from "@/lib/types";

interface Doc {
  kind: VehicleDocumentKind;
  label: string;
  url: string | null;
  detail: string;
  chip: { label: string; tone: StatusTone } | null;
  optional?: boolean;
}

function documents(v: Vehicle): Doc[] {
  const days = daysUntil(v.insurance_expiry);
  const ends = v.insurance_expiry ? format(new Date(v.insurance_expiry), "d MMM yyyy") : null;
  const insuranceChip =
    days === null
      ? null
      : days < 0
        ? { label: "Expired", tone: "warning" as const }
        : days <= INSURANCE_WARNING_DAYS
          ? { label: `Ends in ${days} day${days === 1 ? "" : "s"}`, tone: "warning" as const }
          : { label: `Valid until ${ends}`, tone: "success" as const };
  return [
    {
      kind: "insurance",
      label: "Insurance certificate",
      url: v.insurance_doc,
      detail: v.insurance_number ? `Policy ${v.insurance_number}` : "Policy number not added",
      chip: v.insurance_doc ? insuranceChip : null,
    },
    {
      kind: "inspection",
      label: "Inspection report",
      url: v.inspection_doc,
      detail: "The latest inspection",
      chip: null,
    },
    {
      kind: "service",
      label: "Service record",
      url: v.service_doc ?? null,
      detail:
        v.next_service_km !== null
          ? `Next service at ${v.next_service_km.toLocaleString()} km`
          : "The latest service tag or invoice",
      chip: null,
      optional: true,
    },
  ];
}

const smallButton =
  "inline-flex items-center gap-1.5 rounded-ui border border-surface-border bg-surface px-3 py-1.5 text-xs font-semibold text-ink-primary transition-colors hover:bg-surface-hover disabled:opacity-60";

export default function VehicleDocumentsCard({
  vehicle,
  onUpdated,
}: {
  vehicle: Vehicle;
  onUpdated: (v: Vehicle) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [target, setTarget] = useState<VehicleDocumentKind | null>(null);
  const [uploading, setUploading] = useState<VehicleDocumentKind | null>(null);
  const [viewing, setViewing] = useState<Doc | null>(null);

  const choose = (kind: VehicleDocumentKind) => {
    setTarget(kind);
    input.current?.click();
  };

  const upload = async (file: File | undefined) => {
    if (!file || !target) return;
    const kind = target;
    setUploading(kind);
    try {
      onUpdated(await vehicleProfileApi.uploadDocument(vehicle.id, kind, file));
      toast.success("Document saved.");
    } catch (err) {
      toast.error(getApiErrorMessage(err, "We couldn't upload the document. Try again."));
    } finally {
      setUploading(null);
    }
  };

  return (
    <div id="documents" className="scroll-mt-24">
      <PortalCard icon={FileText} title="Documents" description="Keep these current so the car can always go out.">
        <input
          ref={input}
          type="file"
          accept="application/pdf,image/*"
          className="hidden"
          aria-label="Choose a document"
          onChange={(e) => {
            void upload(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <ul className="divide-y divide-surface-border">
          {documents(vehicle).map((doc) => {
            const has = Boolean(doc.url);
            const StateIcon = has ? CheckCircle : WarningCircle;
            return (
              <li key={doc.kind} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <StateIcon
                    size={22}
                    weight="fill"
                    aria-hidden="true"
                    className={`mt-0.5 shrink-0 ${has ? "text-success" : doc.optional ? "text-ink-faint" : "text-warning"}`}
                  />
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink-primary">
                      {doc.label}
                      {doc.optional && !has && <span className="text-xs font-normal text-ink-subtle">Optional</span>}
                      {doc.chip && <StatusBadge tone={doc.chip.tone} label={doc.chip.label} dot={false} />}
                    </p>
                    <p className="mt-0.5 truncate text-sm text-ink-muted">{has ? doc.detail : "Not uploaded yet"}</p>
                  </div>
                </div>
                <div className="flex shrink-0 gap-2 pl-9 sm:pl-0">
                  {has && (
                    <button type="button" className={smallButton} onClick={() => setViewing(doc)}>
                      <Eye size={14} weight="bold" aria-hidden="true" /> View
                    </button>
                  )}
                  <button
                    type="button"
                    className={smallButton}
                    disabled={uploading !== null}
                    onClick={() => choose(doc.kind)}
                  >
                    {uploading === doc.kind ? (
                      <CircleNotch size={14} className="animate-spin" aria-hidden="true" />
                    ) : (
                      <UploadSimple size={14} weight="bold" aria-hidden="true" />
                    )}
                    {uploading === doc.kind ? "Uploading…" : has ? "Replace" : "Upload"}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </PortalCard>
      <SecureLightbox url={viewing?.url ?? null} title={viewing?.label} onClose={() => setViewing(null)} />
    </div>
  );
}
