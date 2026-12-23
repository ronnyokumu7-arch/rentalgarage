// src/components/agency-partners/detail/TimeOffRow.tsx
// One time-off request: the days, why, and what the agency can do with it.
"use client";

import { Warning } from "@phosphor-icons/react";
import ActionMenu from "@/components/ui/ActionMenu";
import StatusBadge from "@/components/ui/StatusBadge";
import type { PartnerDialogs } from "@/hooks/agency-partners/usePartnerDialogs";
import { dayRange, money, TIME_OFF_KIND, TIME_OFF_STATUS, todayInNairobi } from "@/lib/agency-partners/format";
import type { PartnerTimeOff } from "@/lib/agency-partners/types";

export default function TimeOffRow({ request, dialogs }: { request: PartnerTimeOff; dialogs: PartnerDialogs }) {
  const status = TIME_OFF_STATUS[request.status];
  const pending = request.status === "pending";
  const releasable = request.status === "approved" && request.ends_on >= todayInNairobi();
  const clash = request.clashing_booking;

  return (
    <li className="space-y-2 py-3">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-ink-primary">
            {dayRange(request.starts_on, request.ends_on)}
            <span className="font-normal text-ink-muted">
              {" "}
              · {request.days} {request.days === 1 ? "day" : "days"}
            </span>
          </p>
          <p className="truncate text-xs text-ink-muted">
            {TIME_OFF_KIND[request.kind]} · {request.plate_number ?? "Car no longer with you"}
            {request.car_name && ` · ${request.car_name}`}
          </p>
          {request.cost &&
            Number(request.cost) > 0 &&
            (request.status === "pending" || request.status === "approved") && (
              <p className="text-xs text-ink-secondary">
                {request.status === "pending" ? "Will cost the partner" : "Costs the partner"}{" "}
                <span className="font-semibold">{money(request.cost)}</span>, taken from their monthly pay
              </p>
            )}
        </div>
        <StatusBadge label={status.label} tone={status.tone} size="sm" dot={false} />
        {releasable && (
          <ActionMenu
            items={[
              {
                label: "Cancel time off",
                variant: "danger",
                onClick: () => dialogs.open({ kind: "releaseTimeOff", request }),
              },
            ]}
          />
        )}
      </div>

      {request.partner_note && <p className="text-xs text-ink-secondary">Partner: {request.partner_note}</p>}
      {request.agency_note && <p className="text-xs text-ink-secondary">You: {request.agency_note}</p>}

      {pending && clash && (
        <p className="flex items-start gap-1.5 rounded-ui border border-warning-border bg-warning-bg px-3 py-2 text-xs text-warning-text">
          <Warning size={14} weight="fill" aria-hidden="true" className="mt-px shrink-0" />
          Booking {clash} uses this car on these days. Move it to another car before approving, or decline.
        </p>
      )}

      {pending && (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => dialogs.open({ kind: "approveTimeOff", request })}
            disabled={Boolean(clash)}
            title={clash ? `Booking ${clash} is in the way` : undefined}
            className="btn-primary rounded-ui px-3 py-1.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50"
          >
            Approve
          </button>
          <button
            type="button"
            onClick={() => dialogs.open({ kind: "declineTimeOff", request })}
            className="rounded-ui border border-surface-border px-3 py-1.5 text-xs font-semibold text-ink-secondary transition-colors hover:bg-surface-hover"
          >
            Decline
          </button>
        </div>
      )}
    </li>
  );
}
