// src/components/admin/agency-requests/AgencyRequestCard.tsx
// One demo request: who asked, how to reach them, and what to do with it.
"use client";

import Link from "next/link";
import {
  Buildings,
  Car,
  ChatCircleText,
  EnvelopeSimple,
  MapPin,
  Phone,
  Plus,
  ArrowCounterClockwise,
  X,
  WhatsappLogo,
} from "@phosphor-icons/react/ssr";
import Button, { buttonClass } from "@/components/ui/Button";
import Label from "@/components/ui/Label";
import StatusBadge from "@/components/ui/StatusBadge";
import { AGENCY_REQUEST_STATUS, statusOf } from "@/lib/status";
import type { AgencyRequest } from "@/lib/api/agencyRequests";
import PersonName from "@/components/ui/PersonName";

interface AgencyRequestCardProps {
  request: AgencyRequest;
  saving: boolean;
  onReject: (request: AgencyRequest) => void;
  onReopen: (request: AgencyRequest) => void;
}

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-KE", { dateStyle: "medium", timeStyle: "short" });

const LINK = "font-medium text-ink-primary hover:text-primary transition-colors break-all";

export default function AgencyRequestCard({ request, saving, onReject, onReopen }: AgencyRequestCardProps) {
  const phoneDigits = request.phone.replace(/\D/g, "");
  return (
    <article className="rounded-ui border border-surface-border bg-surface shadow-[var(--shadow-card)] p-4 sm:p-5 space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-ui border border-primary/20 bg-primary-subtle text-primary-text">
            <Buildings size={20} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3 className="font-display text-base font-bold text-ink-primary break-words">{request.agency_name}</h3>
            <p className="text-sm text-ink-muted">
              <PersonName name={request.contact_name} /> · asked {when(request.created_at)}
            </p>
          </div>
        </div>
        <StatusBadge {...statusOf(AGENCY_REQUEST_STATUS, request.status)} />
      </header>

      <div className="flex flex-wrap gap-x-4 gap-y-2">
        <Label icon={Car}>{request.fleet_size} cars</Label>
        <Label icon={MapPin}>{request.town}</Label>
      </div>

      <dl className="grid gap-2 text-sm sm:grid-cols-2">
        <div className="flex items-center gap-2 min-w-0">
          <EnvelopeSimple size={16} className="shrink-0 text-ink-subtle" aria-hidden="true" />
          <dt className="sr-only">Email</dt>
          <dd className="min-w-0">
            <a href={`mailto:${request.email}`} className={LINK}>
              {request.email}
            </a>
          </dd>
        </div>
        <div className="flex items-center gap-2 min-w-0">
          <Phone size={16} className="shrink-0 text-ink-subtle" aria-hidden="true" />
          <dt className="sr-only">Phone</dt>
          <dd className="flex items-center gap-3 min-w-0">
            <a href={`tel:${request.phone}`} className={LINK}>
              {request.phone}
            </a>
            <a
              href={`https://wa.me/${phoneDigits}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-success-text hover:underline"
            >
              <WhatsappLogo size={14} aria-hidden="true" /> WhatsApp
            </a>
          </dd>
        </div>
      </dl>

      {request.message && (
        <div className="flex gap-2 rounded-ui border border-surface-border bg-surface-sunken p-3 text-sm text-ink-secondary">
          <ChatCircleText size={16} className="mt-0.5 shrink-0 text-ink-subtle" aria-hidden="true" />
          <p className="whitespace-pre-line break-words">{request.message}</p>
        </div>
      )}

      {request.review_note && (
        <p className="text-sm text-ink-muted">
          <span className="font-semibold text-ink-secondary">Your note:</span> {request.review_note}
        </p>
      )}

      <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-surface-border pt-4">
        {request.status === "new" && (
          <>
            <Button variant="ghost" size="sm" icon={X} disabled={saving} onClick={() => onReject(request)}>
              Reject
            </Button>
            <Link href={`/super-admin/agencies/new?request=${request.id}`} className={buttonClass({ size: "sm" })}>
              <Plus size={14} weight="bold" aria-hidden="true" />
              Create agency
            </Link>
          </>
        )}
        {request.status === "rejected" && (
          <Button
            variant="secondary"
            size="sm"
            icon={ArrowCounterClockwise}
            loading={saving}
            onClick={() => onReopen(request)}
          >
            Move back to New
          </Button>
        )}
        {request.status === "approved" && request.tenant_id && (
          <Link
            href={`/super-admin/agencies/${request.tenant_id}`}
            className="text-sm font-semibold text-primary hover:underline"
          >
            Open the agency
          </Link>
        )}
      </footer>
    </article>
  );
}
