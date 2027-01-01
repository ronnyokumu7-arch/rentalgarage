// src/components/bookings/booking_list/mobile/BookingCard.tsx
// One booking on the phone list: its own card on the page background, the same
// look as the client portal's booking cards, with what the agency needs (the
// client and how to reach them, payment). Tapping it opens the booking's actions.
"use client";

import { useCallback } from "react";
import { format } from "date-fns";
import {
  Car,
  ChatCircle as MessageCircle,
  Clock,
  Phone,
  SealCheck as BadgeCheck,
  WarningCircle as AlertCircle,
} from "@phosphor-icons/react/ssr";
import { getWhatsAppNumber } from "./helpers";
import { displayPhone } from "@/lib/phone";
import { getClientDisplayName } from "@/lib/client-name";
import { formatPlate } from "@/lib/fleet/constants";
import type { Booking, Client, Vehicle } from "@/lib/types";
import { listPrice } from "@/lib/booking-detail/money";
import type { BookingPaymentPill } from "./types";
import StatusBadge from "@/components/ui/StatusBadge";
import { AVATAR_TONE } from "@/lib/status";
import { bookingStatus } from "@/lib/bookings/onTime";

interface BookingCardProps {
  item: Booking;
  client?: Client;
  vehicle?: Vehicle;
  paymentPill: BookingPaymentPill;
  onClick: () => void;
  /** Linked from Recent Activity: marked and scrolled into view. */
  highlighted?: boolean;
}

const DAY_MS = 86_400_000;

/** "25/12/2026", the same as the desktop table. */
const shortDate = (iso?: string | null) => {
  const d = iso ? new Date(iso) : null;
  return d && !isNaN(d.getTime()) ? format(d, "dd/MM/yyyy") : "—";
};

const tripDays = (item: Booking) => {
  const ms = new Date(item.end_date).getTime() - new Date(item.start_date).getTime();
  if (!isFinite(ms) || ms <= 0) return null;
  const days = Math.max(1, Math.round(ms / DAY_MS));
  return `${days} ${days === 1 ? "day" : "days"}`;
};

// Small round buttons, so a long number never pushes the card wider than the phone.
const CONTACT_BUTTON =
  "inline-flex h-9 w-9 items-center justify-center rounded-full border border-surface-border bg-surface-hover text-ink-secondary transition-colors hover:bg-surface-border hover:text-ink";

export default function BookingCard({
  item,
  client,
  vehicle,
  paymentPill,
  onClick,
  highlighted = false,
}: BookingCardProps) {
  const scrollIntoViewOnce = useCallback((el: HTMLDivElement | null) => {
    el?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, []);

  const status = bookingStatus(item);
  const clientName = getClientDisplayName(client?.full_name) || `Client #${item.client_id}`;
  const phone = client?.phone ? displayPhone(client.phone) : null;
  const waNumber = getWhatsAppNumber(client?.phone);
  const days = tripDays(item);
  const PaymentIcon = paymentPill.isPaid ? BadgeCheck : AlertCircle;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick();
        }
      }}
      data-highlighted={highlighted || undefined}
      aria-current={highlighted || undefined}
      ref={highlighted ? scrollIntoViewOnce : undefined}
      className={`flex flex-col rounded-ui border bg-surface p-5 shadow-card transition-shadow cursor-pointer select-none hover:shadow-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
        highlighted ? "border-primary ring-2 ring-primary/30" : "border-surface-border"
      }`}
    >
      {/* Status and reference */}
      <div className="mb-4 flex items-start justify-between gap-3">
        <StatusBadge {...status} />
        <span className="truncate font-mono text-xs text-ink-muted">{item.booking_number || `BK-${item.id}`}</span>
      </div>

      {/* The car */}
      <div className="flex items-center gap-3">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-ui border ${AVATAR_TONE[status.tone]}`}
          title={status.label}
        >
          <Car size={20} weight="bold" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <p className="truncate font-display text-sm font-bold text-ink">
            {vehicle ? `${vehicle.make} ${vehicle.model}` : `Vehicle #${item.vehicle_id}`}
          </p>
          {vehicle?.plate_number && (
            <p className="truncate font-mono text-xs text-ink-muted">{formatPlate(vehicle.plate_number)}</p>
          )}
        </div>
      </div>

      {/* The client, and how to reach them */}
      <div className="mt-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-ink">{clientName}</p>
          {phone && <p className="truncate text-xs text-ink-muted">{phone}</p>}
        </div>
        {client?.phone && (
          <div className="flex shrink-0 items-center gap-2">
            <a
              href={`tel:${client.phone.replace(/\s/g, "")}`}
              onClick={(e) => e.stopPropagation()}
              className={CONTACT_BUTTON}
              aria-label={`Call ${clientName}`}
              title="Call"
            >
              <Phone size={16} aria-hidden="true" />
            </a>
            {waNumber && (
              <a
                href={`https://wa.me/${waNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className={CONTACT_BUTTON}
                aria-label={`Message ${clientName} on WhatsApp`}
                title="Message"
              >
                <MessageCircle size={16} aria-hidden="true" />
              </a>
            )}
          </div>
        )}
      </div>

      {/* Dates */}
      <div className="mt-4 flex items-center gap-2 rounded-ui border border-surface-border-subtle bg-bg/50 p-2.5 text-xs text-ink-muted">
        <Clock size={14} weight="bold" aria-hidden="true" />
        <span>
          {shortDate(item.start_date)} <span className="mx-1 text-ink-faint">→</span> {shortDate(item.end_date)}
        </span>
        {days && <span className="ml-auto whitespace-nowrap">{days}</span>}
      </div>

      {/* Total and payment */}
      <div className="mt-4 flex items-end justify-between gap-3 border-t border-surface-border pt-4">
        <div className="min-w-0">
          <p className="text-2xs font-bold uppercase tracking-wider text-ink-muted">Total</p>
          <p className="font-display text-lg font-bold text-ink">
            {item.currency_code || "KES"} {listPrice(item).toLocaleString()}
          </p>
        </div>
        <StatusBadge
          look="label"
          label={paymentPill.label}
          tone={paymentPill.tone}
          icon={PaymentIcon}
          className="mb-1 shrink-0"
        />
      </div>
    </div>
  );
}
