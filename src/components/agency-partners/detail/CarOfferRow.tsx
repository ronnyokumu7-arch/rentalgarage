// src/components/agency-partners/detail/CarOfferRow.tsx
// One offered car: its details, its documents, and what the agency can do with it.
"use client";

import Link from "next/link";
import { ArrowSquareOut, Warning } from "@phosphor-icons/react";
import StatusBadge from "@/components/ui/StatusBadge";
import Spinner from "@/components/ui/Spinner";
import type { PartnerDialogs } from "@/hooks/agency-partners/usePartnerDialogs";
import { CAR_OFFER_STATUS, formatDay } from "@/lib/agency-partners/format";
import type { CarOffer } from "@/lib/agency-partners/types";
import { bodyAndSeats } from "@/lib/fleet/body-types";

type DocKind = "insurance" | "inspection" | "service";
const DOCS: { kind: DocKind; label: string }[] = [
  { kind: "insurance", label: "Insurance" },
  { kind: "inspection", label: "Inspection report" },
  { kind: "service", label: "Service record" },
];

interface Props {
  offer: CarOffer;
  blockedReason: string | null;
  dialogs: PartnerDialogs;
  onOpenDocument: (kind: DocKind) => void;
  isOpening: (kind: DocKind) => boolean;
}

export default function CarOfferRow({ offer, blockedReason, dialogs, onOpenDocument, isOpening }: Props) {
  const status = CAR_OFFER_STATUS[offer.status];
  const toReview = offer.status === "submitted";
  const mileage =
    offer.current_mileage === null ? "mileage not given" : `${offer.current_mileage.toLocaleString("en-KE")} km`;

  return (
    <li className="space-y-3 py-4">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-ink-primary">
            {offer.plate_number}
            <span className="font-normal text-ink-muted">
              {" "}
              · {offer.year} {offer.make} {offer.model}
            </span>
          </p>
          <p className="text-xs text-ink-muted">
            {offer.rate_type && (
              <span className="font-semibold text-ink-secondary">
                {offer.rate_type === "monthly" ? "Wants a fixed monthly pay" : "Wants pay per trip day"} ·{" "}
              </span>
            )}
            {bodyAndSeats(offer.body_type, offer.seats) ?? "body type not given"} · {mileage}
            {offer.next_service_km !== null && ` · next service ${offer.next_service_km.toLocaleString("en-KE")} km`} ·
            insurance {offer.insurance_number ?? "—"}, expires {formatDay(offer.insurance_expiry)}
            {offer.submitted_at && ` · sent ${formatDay(offer.submitted_at)}`}
          </p>
        </div>
        <StatusBadge label={status.label} tone={status.tone} size="sm" dot={false} />
      </div>

      {offer.features.length > 0 && (
        <p className="text-xs text-ink-secondary">Comes with: {offer.features.join(", ")}</p>
      )}
      {offer.partner_note && <p className="text-xs text-ink-secondary">Partner: {offer.partner_note}</p>}
      {offer.agency_note && <p className="text-xs text-ink-secondary">You: {offer.agency_note}</p>}

      <div className="flex flex-wrap gap-2">
        {DOCS.map(({ kind, label }) =>
          offer[`has_${kind}_doc`] ? (
            <button
              key={kind}
              type="button"
              onClick={() => onOpenDocument(kind)}
              disabled={isOpening(kind)}
              className="inline-flex items-center gap-1.5 rounded-ui border border-surface-border px-2.5 py-1.5 text-xs font-semibold text-ink-secondary transition-colors hover:bg-surface-hover disabled:opacity-50"
            >
              {isOpening(kind) ? <Spinner size="sm" /> : <ArrowSquareOut size={14} aria-hidden="true" />}
              {label}
            </button>
          ) : null
        )}
        {offer.status === "approved" && offer.vehicle_id && (
          <Link
            href={`/dashboard/fleet/${offer.vehicle_id}`}
            className="inline-flex items-center gap-1.5 rounded-ui border border-surface-border px-2.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-surface-hover"
          >
            Open in Fleet
          </Link>
        )}
      </div>

      {toReview && blockedReason && (
        <p className="flex items-start gap-1.5 rounded-ui border border-warning-border bg-warning-bg px-3 py-2 text-xs text-warning-text">
          <Warning size={14} weight="fill" aria-hidden="true" className="mt-px shrink-0" />
          {blockedReason}
        </p>
      )}

      {toReview && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => dialogs.open({ kind: "approveCar", offer })}
            disabled={!!blockedReason}
            className="btn-primary rounded-ui px-3 py-1.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50"
          >
            Accept
          </button>
          <button
            type="button"
            onClick={() => dialogs.open({ kind: "carChanges", offer })}
            className="rounded-ui border border-surface-border px-3 py-1.5 text-xs font-semibold text-ink-secondary transition-colors hover:bg-surface-hover"
          >
            Ask for changes
          </button>
          <button
            type="button"
            onClick={() => dialogs.open({ kind: "declineCar", offer })}
            className="rounded-ui px-3 py-1.5 text-xs font-semibold text-ink-muted transition-colors hover:text-danger-text"
          >
            Decline
          </button>
        </div>
      )}
    </li>
  );
}
