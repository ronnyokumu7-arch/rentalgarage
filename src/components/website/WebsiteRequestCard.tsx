// src/components/website/WebsiteRequestCard.tsx
// One request from the agency's website: what they want, when, the price the
// website showed them, how to reach them, and what to do next.
"use client";

import {
  AirplaneLanding,
  ArrowCounterClockwise,
  ArrowRight,
  CalendarBlank,
  Car,
  ChatCircleText,
  CheckCircle,
  EnvelopeSimple,
  FirstAidKit,
  MapPin,
  Phone,
  PhoneCall,
  SteeringWheel,
  WhatsappLogo,
  X,
} from "@phosphor-icons/react/ssr";
import Button from "@/components/ui/Button";
import Label from "@/components/ui/Label";
import PersonName from "@/components/ui/PersonName";
import StatusBadge from "@/components/ui/StatusBadge";
import { WEBSITE_REQUEST_STATUS, statusOf, type WebsiteRequestStatus } from "@/lib/status";
import type { WebsiteRequest, WebsiteService } from "@/lib/api/agencyWebsite";

interface Props {
  request: WebsiteRequest;
  saving: boolean;
  onMove: (request: WebsiteRequest, next: WebsiteRequestStatus) => void;
}

const SERVICE: Record<WebsiteService, { label: string; icon: typeof Car }> = {
  self_drive: { label: "Self-drive", icon: Car },
  with_driver: { label: "With a driver", icon: SteeringWheel },
  airport_pickup: { label: "Airport pickup", icon: AirplaneLanding },
};

const day = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
const asked = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
const kes = (n: number) => `KES ${n.toLocaleString("en-KE")}`;

const LINK = "font-medium text-ink-primary hover:text-primary transition-colors break-all";

function whatsapp(phone: string) {
  const digits = phone.replace(/\D/g, "");
  return `https://wa.me/${digits.startsWith("0") ? `254${digits.slice(1)}` : digits}`;
}

export default function WebsiteRequestCard({ request, saving, onMove }: Props) {
  const service = SERVICE[request.service] ?? SERVICE.self_drive;
  const days =
    request.return_at &&
    Math.max(1, Math.ceil((+new Date(request.return_at) - +new Date(request.pickup_at)) / 86_400_000));

  return (
    <article className="rounded-ui border border-surface-border bg-surface shadow-[var(--shadow-card)] p-4 sm:p-5 space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-ui border border-primary/20 bg-primary-subtle text-primary-text">
            <service.icon size={20} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3 className="font-display text-base font-bold text-ink-primary break-words">
              {request.car_label ?? service.label}
            </h3>
            <p className="text-sm text-ink-muted">
              <PersonName name={request.full_name} /> · sent {asked(request.created_at)}
            </p>
          </div>
        </div>
        <StatusBadge {...statusOf(WEBSITE_REQUEST_STATUS, request.status)} />
      </header>

      {/* When and where, then the price the website showed them. */}
      <div className="rounded-ui border border-surface-border bg-surface-sunken p-3 space-y-2">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold text-ink-primary">
          <CalendarBlank size={16} className="text-ink-subtle" aria-hidden="true" />
          <span>{day(request.pickup_at)}</span>
          {request.return_at && (
            <>
              <ArrowRight size={14} className="text-ink-subtle" aria-hidden="true" />
              <span>{day(request.return_at)}</span>
              <span className="font-normal text-ink-muted">
                · {days} {days === 1 ? "day" : "days"}
              </span>
            </>
          )}
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          <Label icon={service.icon}>{service.label}</Label>
          <Label icon={MapPin}>{request.pickup_place}</Label>
          {request.flight && <Label icon={AirplaneLanding}>Flight {request.flight}</Label>}
          {request.quoted_total != null && (
            <span className="text-sm text-ink-secondary">
              Website price <span className="font-semibold text-ink-primary">{kes(request.quoted_total)}</span>
            </span>
          )}
        </div>
      </div>

      <dl className="grid gap-2 text-sm sm:grid-cols-2">
        <div className="flex items-center gap-2 min-w-0">
          <Phone size={16} className="shrink-0 text-ink-subtle" aria-hidden="true" />
          <dt className="sr-only">Phone</dt>
          <dd className="flex flex-wrap items-center gap-x-3 min-w-0">
            <a href={`tel:${request.phone}`} className={LINK}>
              {request.phone}
            </a>
            <a
              href={whatsapp(request.phone)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-success-text hover:underline"
            >
              <WhatsappLogo size={14} aria-hidden="true" /> WhatsApp
            </a>
          </dd>
        </div>
        {request.email && (
          <div className="flex items-center gap-2 min-w-0">
            <EnvelopeSimple size={16} className="shrink-0 text-ink-subtle" aria-hidden="true" />
            <dt className="sr-only">Email</dt>
            <dd className="min-w-0">
              <a href={`mailto:${request.email}`} className={LINK}>
                {request.email}
              </a>
            </dd>
          </div>
        )}
        {(request.emergency_name || request.emergency_phone) && (
          <div className="flex items-start gap-2 min-w-0 sm:col-span-2">
            <FirstAidKit size={16} className="mt-0.5 shrink-0 text-ink-subtle" aria-hidden="true" />
            <dt className="sr-only">Emergency contact</dt>
            <dd className="min-w-0 text-ink-primary">
              <span className="text-ink-muted">Emergency: </span>
              {request.emergency_name && <PersonName name={request.emergency_name} />}
              {request.emergency_name && request.emergency_phone && " · "}
              {request.emergency_phone && (
                <a href={`tel:${request.emergency_phone}`} className={`${LINK} whitespace-nowrap`}>
                  {request.emergency_phone}
                </a>
              )}
            </dd>
          </div>
        )}
      </dl>

      {request.message && (
        <div className="flex gap-2 rounded-ui border border-surface-border bg-surface-sunken p-3 text-sm text-ink-secondary">
          <ChatCircleText size={16} className="mt-0.5 shrink-0 text-ink-subtle" aria-hidden="true" />
          <p className="whitespace-pre-line break-words">{request.message}</p>
        </div>
      )}

      <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-surface-border pt-4">
        {(request.status === "new" || request.status === "contacted") && (
          <Button variant="ghost" size="sm" icon={X} disabled={saving} onClick={() => onMove(request, "closed")}>
            Close
          </Button>
        )}
        {request.status === "new" && (
          <Button size="sm" icon={PhoneCall} loading={saving} onClick={() => onMove(request, "contacted")}>
            Mark contacted
          </Button>
        )}
        {request.status === "contacted" && (
          <Button size="sm" icon={CheckCircle} loading={saving} onClick={() => onMove(request, "booked")}>
            Mark booked
          </Button>
        )}
        {(request.status === "closed" || request.status === "booked") && (
          <Button
            variant="secondary"
            size="sm"
            icon={ArrowCounterClockwise}
            loading={saving}
            onClick={() => onMove(request, "new")}
          >
            Move back to New
          </Button>
        )}
      </footer>
    </article>
  );
}
