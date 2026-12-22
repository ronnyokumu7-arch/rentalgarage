// src/components/partner/car/TimeOffList.tsx
// The car's time-off requests and the agency's answers.
"use client";

import Badge from "@/components/ui/Badge";
import Spinner from "@/components/ui/Spinner";
import { dayRange, money, plural, TIME_OFF_KIND, TIME_OFF_STATUS } from "@/lib/partner/format";
import type { PortalTimeOff } from "@/lib/partner/types";

interface Props {
  requests: PortalTimeOff[];
  cancelling: number | null;
  onCancel: (id: number) => void;
}

export default function TimeOffList({ requests, cancelling, onCancel }: Props) {
  return (
    <ul className="divide-y divide-surface-border">
      {requests.map((r) => {
        const status = TIME_OFF_STATUS[r.status];
        return (
          <li key={r.id} className="space-y-1.5 py-3 first:pt-0 last:pb-0">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink-primary">{dayRange(r.starts_on, r.ends_on)}</p>
                <p className="text-xs text-ink-muted">
                  {TIME_OFF_KIND[r.kind]} · {plural(r.days, "day")}
                  {r.cost && Number(r.cost) > 0 && r.status === "pending" && <> · will cost {money(r.cost)}</>}
                  {r.cost && Number(r.cost) > 0 && r.status === "approved" && <> · {money(r.cost)} from your pay</>}
                </p>
              </div>
              <Badge variant={status.variant} size="sm">
                {status.label}
              </Badge>
            </div>
            {r.note && <p className="text-xs text-ink-secondary">You wrote: {r.note}</p>}
            {r.agency_note && <p className="text-xs text-ink-secondary">Agency: {r.agency_note}</p>}
            {r.status === "pending" && (
              <button
                type="button"
                onClick={() => onCancel(r.id)}
                disabled={cancelling !== null}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted transition-colors hover:text-danger-text disabled:opacity-50"
              >
                {cancelling === r.id && <Spinner size="sm" />}
                Cancel request
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
