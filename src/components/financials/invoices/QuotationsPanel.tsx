// src/components/financials/invoices/QuotationsPanel.tsx
// Desktop Invoices page: the column beside the invoice table for quotes that
// have not become a booking yet, grouped Sent / Accepted / Expired
// (lib/quotations/panel.ts). Renders nothing when there are none, so the
// table takes the full width again.
"use client";

import { useState } from "react";
import { CalendarBlank, CalendarPlus, Clock, Scroll, Trash } from "@phosphor-icons/react/ssr";
import Button from "@/components/ui/Button";
import { useNewBookingChoices } from "@/components/bookings/NewBookingButton";
import type { NewBookingPrefill } from "@/hooks/bookings/useNewBooking";
import ShareLinkButtons from "@/components/ui/ShareLinkButtons";
import PersonName from "@/components/ui/PersonName";
import { quotationsApi, type Quotation } from "@/lib/api/invoices";
import { QUOTE_GROUPS, groupQuotes, quoteLink, quoteStateLine, type QuoteGroup } from "@/lib/quotations/panel";
import { formatDay } from "@/lib/format-date";
import { confirmAction } from "@/lib/utils/confirmAction";
import { errorToastShown } from "@/lib/api-client";
import toast from "@/lib/notifications";

interface QuotationsPanelProps {
  quotations: Quotation[];
  onChanged: () => void;
  className?: string;
}

const money = (q: Quotation) => `${q.currency_code} ${Math.round(Number(q.amount_due)).toLocaleString("en-US")}`;

const STATE_TONE: Record<QuoteGroup, string> = {
  sent: "text-info",
  accepted: "text-success",
  closed: "text-warning",
};

export function hasPanelQuotes(quotations: Quotation[]): boolean {
  const g = groupQuotes(quotations);
  return g.sent.length + g.accepted.length + g.closed.length > 0;
}

// The booking window that matches the quote's service.
const bookingKind = (serviceType: string) =>
  serviceType === "selfdrive" ? "selfdrive" : serviceType.includes("airport") ? "airport" : "chauffeur";

export default function QuotationsPanel({ quotations, onChanged, className = "" }: QuotationsPanelProps) {
  // Accepted quotes are booked the usual way: New Booking, filled in from the quote.
  const [prefill, setPrefill] = useState<NewBookingPrefill | undefined>(undefined);
  const booking = useNewBookingChoices(prefill);
  const groups = groupQuotes(quotations);
  const total = groups.sent.length + groups.accepted.length + groups.closed.length;
  if (total === 0) return booking.modals;

  const book = (q: Quotation) => {
    setPrefill({
      vehicleId: q.vehicle_id,
      clientId: q.client_id ?? undefined,
      quotation: {
        id: q.id,
        pickupAt: q.pickup_at,
        returnAt: q.scheduled_return_at,
        pickupLocation: q.pickup_location,
        returnLocation: q.return_location,
        destination: q.destination,
      },
    });
    booking.options.find((o) => o.id === bookingKind(q.service_type))?.onSelect();
  };

  const remove = async (q: Quotation) => {
    const ok = await confirmAction(
      `Delete quotation ${q.quotation_number} for ${q.client_name}? Its link stops working and it is removed for good.`,
      { title: "Delete quotation", confirmLabel: "Delete", danger: true }
    );
    if (!ok) return;
    try {
      await quotationsApi.delete(q.id);
      toast.success(`Quotation ${q.quotation_number} deleted`);
      onChanged();
    } catch (error) {
      if (!errorToastShown(error)) toast.error("Couldn't delete this quotation. Try again.");
    }
  };

  return (
    <aside
      aria-label="Quotations"
      className={`rounded-ui border border-surface-border bg-surface shadow-[var(--shadow-card)] overflow-hidden ${className}`}
    >
      <div className="flex items-center gap-3 border-b border-surface-border px-5 py-4">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-ui bg-primary/10 text-primary">
          <Scroll size={18} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-ink-primary">Quotations</h2>
          <p className="text-xs text-ink-muted">Not booked yet</p>
        </div>
        <span className="ml-auto text-sm font-semibold tabular-nums text-ink-secondary">{total}</span>
      </div>

      <div className="max-h-[calc(100vh-14rem)] overflow-y-auto">
        {QUOTE_GROUPS.map(({ id, title, hint }) => {
          const list = groups[id];
          if (list.length === 0) return null;
          return (
            <section key={id} aria-label={title}>
              <header className="flex items-baseline gap-2 bg-surface-hover/60 px-5 py-2" title={hint}>
                <h3 className="text-2xs font-semibold uppercase tracking-wider text-ink-muted">{title}</h3>
                <span className="text-2xs font-semibold tabular-nums text-ink-muted">{list.length}</span>
                <span className="ml-auto truncate text-2xs text-ink-muted">{hint}</span>
              </header>
              <ul className="divide-y divide-surface-border">
                {list.map((q) => (
                  <li key={q.id} className="space-y-2.5 px-5 py-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink-primary">
                          <PersonName name={q.client_name} />
                        </p>
                        <p className="font-mono text-xs text-ink-muted">{q.quotation_number}</p>
                      </div>
                      <p className="shrink-0 text-sm font-semibold tabular-nums text-ink-primary">{money(q)}</p>
                    </div>
                    <p className="flex items-center gap-1.5 text-xs text-ink-secondary tabular-nums">
                      <CalendarBlank size={13} aria-hidden="true" className="text-ink-muted" />
                      {formatDay(q.pickup_at)} – {formatDay(q.scheduled_return_at)}
                    </p>
                    <p className={`flex items-center gap-1.5 text-xs font-medium ${STATE_TONE[id]}`}>
                      <Clock size={13} aria-hidden="true" />
                      {quoteStateLine(q)}
                    </p>
                    {id === "accepted" && (
                      <Button size="sm" icon={CalendarPlus} fullWidth onClick={() => book(q)}>
                        Create booking
                      </Button>
                    )}
                    {id === "closed" ? (
                      <button
                        type="button"
                        onClick={() => void remove(q)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-danger hover:underline cursor-pointer"
                      >
                        <Trash size={13} aria-hidden="true" /> Delete now
                      </button>
                    ) : (
                      <ShareLinkButtons
                        url={quoteLink(q)}
                        text={`Your quotation ${q.quotation_number} is ready here:`}
                        size="sm"
                        whatsapp
                        trailing={
                          <button
                            type="button"
                            onClick={() => void remove(q)}
                            aria-label={`Delete quotation ${q.quotation_number}`}
                            title="Delete quotation"
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-ui border border-surface-border text-ink-muted transition-colors hover:border-danger/40 hover:text-danger cursor-pointer"
                          >
                            <Trash size={14} aria-hidden="true" />
                          </button>
                        }
                      />
                    )}
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
      {booking.modals}
    </aside>
  );
}
