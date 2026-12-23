// src/components/booking-detail/BookingHistoryCard.tsx
// Who did what on this booking, and when: the booking, its contract, invoices and payments.
"use client";

import { useState } from "react";
import { ClockCounterClockwise } from "@phosphor-icons/react";
import PortalCard from "@/components/partner/shared/PortalCard";
import type { BookingOverview, OverviewEvent } from "@/lib/api/bookingDetail";
import { dateTime } from "@/lib/booking-detail/format";

const SHOWN = 6;

const TOLD = new Set([
  "booking_cancel_settled",
  "booking_extend",
  "booking_reduce",
  "booking_reschedule",
  "refund_recorded",
  "refund_kept",
  "refund_voided",
]);

/** The one-line story for entries that carry one (how a cancel was settled, what a date change did). */
function detail(e: OverviewEvent): string | null {
  if (!TOLD.has(e.action)) return null;
  const headline = typeof e.summary?.headline === "string" ? e.summary.headline : "";
  const note = typeof e.summary?.note === "string" && e.summary.note.trim() ? ` Note: ${e.summary.note.trim()}` : "";
  return headline + note || null;
}

export default function BookingHistoryCard({
  overview,
  failed,
}: {
  overview: BookingOverview | null;
  failed: boolean;
}) {
  const [all, setAll] = useState(false);
  const events = overview?.history ?? [];
  const shown = all ? events : events.slice(0, SHOWN);

  return (
    <div id="booking-history" className="scroll-mt-24">
      <PortalCard
        icon={ClockCounterClockwise}
        title="History"
        description="Every change, payment and signature, newest first."
      >
        {failed ? (
          <p className="text-sm text-ink-muted">History isn&apos;t available right now.</p>
        ) : !overview ? (
          <div className="h-16 animate-pulse rounded-ui bg-surface-sunken" aria-label="Loading history" />
        ) : events.length === 0 ? (
          <p className="text-sm text-ink-muted">Nothing recorded yet.</p>
        ) : (
          <>
            <ol className="space-y-4 border-l border-surface-border pl-4">
              {shown.map((e) => (
                <li key={e.id} className="relative">
                  <span aria-hidden="true" className="absolute -left-5 top-1.5 h-2 w-2 rounded-full bg-primary" />
                  <p className="text-sm font-semibold text-ink-primary">{e.label}</p>
                  {detail(e) && <p className="mt-0.5 text-sm text-ink-secondary">{detail(e)}</p>}
                  <p className="text-xs text-ink-muted">
                    {dateTime(e.created_at)} · {e.actor_name ?? "System"}
                  </p>
                </li>
              ))}
            </ol>
            {events.length > SHOWN && (
              <button
                type="button"
                onClick={() => setAll((v) => !v)}
                className="mt-4 text-sm font-semibold text-primary hover:underline"
              >
                {all ? "Show less" : `Show all ${events.length}`}
              </button>
            )}
          </>
        )}
      </PortalCard>
    </div>
  );
}
