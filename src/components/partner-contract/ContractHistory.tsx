// src/components/partner-contract/ContractHistory.tsx
// The contract's full story, folded away at the bottom of the page: every version and what changed
// in it, every suggestion and answer, and the signatures. Kept for reference, out of the way.
"use client";

import { CaretDown, ClockCounterClockwise } from "@phosphor-icons/react";
import { contractMoment } from "@/lib/partner-contract/format";
import { plural } from "@/lib/partner-contract/changes";
import { contractHistory, type HistoryEvent, type Side } from "@/lib/partner-contract/history";
import type { ClauseChange, ContractVersion, PartnerContract } from "@/lib/partner-contract/types";
import ClauseChangeCard from "./ClauseChangeCard";
import VersionChangeList from "./VersionChangeList";

interface Props {
  contract: PartnerContract;
  versions: ContractVersion[];
  changes: ClauseChange[];
  side: Side;
  partnerName: string;
  agencyName: string;
}

const DOT: Record<HistoryEvent["tone"], string> = {
  neutral: "bg-ink-faint",
  primary: "bg-primary",
  success: "bg-success",
  danger: "bg-danger",
};

function Event({ event, last, ...p }: { event: HistoryEvent; last: boolean } & Omit<Props, "contract" | "versions">) {
  const hasDetail = Boolean(event.version || event.changes?.length);
  return (
    <li className="relative flex gap-4 pb-6 last:pb-0">
      {!last && <span aria-hidden="true" className="absolute left-[5px] top-4 h-full w-px bg-surface-border" />}
      <span
        aria-hidden="true"
        className={`relative mt-1.5 h-[11px] w-[11px] shrink-0 rounded-full ring-4 ring-surface ${DOT[event.tone]}`}
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
          <p className="text-sm font-semibold text-ink-primary">{event.title}</p>
          <time dateTime={event.at} className="text-xs text-ink-muted">
            {contractMoment(event.at)}
          </time>
        </div>
        {event.detail && <p className="mt-0.5 text-sm text-ink-secondary">{event.detail}</p>}
        {hasDetail && (
          <details className="group/ev mt-2">
            <summary className="inline-flex cursor-pointer list-none items-center gap-1 text-xs font-semibold text-primary">
              {event.version
                ? "Show what changed"
                : event.changes && event.changes.length > 1
                  ? `Show the ${event.changes.length} suggestions`
                  : "Show it"}
              <CaretDown
                size={12}
                weight="bold"
                aria-hidden="true"
                className="transition-transform group-open/ev:rotate-180"
              />
            </summary>
            <div className="mt-3 space-y-3">
              {event.version && (
                <VersionChangeList
                  version={event.version.number}
                  previous={event.version.previous}
                  current={event.version.current}
                  changes={p.changes}
                  side={p.side}
                  partnerName={p.partnerName}
                  agencyName={p.agencyName}
                />
              )}
              {event.changes?.map((c) => (
                <ClauseChangeCard
                  key={c.id}
                  change={c}
                  side={p.side}
                  partnerName={p.partnerName}
                  agencyName={p.agencyName}
                />
              ))}
            </div>
          </details>
        )}
      </div>
    </li>
  );
}

export default function ContractHistory({ contract, versions, changes, side, partnerName, agencyName }: Props) {
  const events = contractHistory(contract, versions, changes, side, partnerName, agencyName);
  if (events.length === 0) return null;
  return (
    <details className="group min-w-0 rounded-ui border border-surface-border bg-surface shadow-card">
      <summary className="flex cursor-pointer list-none items-center gap-4 p-6 sm:px-8">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-ui bg-surface-sunken text-ink-secondary">
          <ClockCounterClockwise size={20} weight="duotone" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-bold text-ink-primary">Contract history</h2>
          <p className="mt-0.5 text-sm text-ink-muted">
            {plural(events.length, "event", "events")} · every version, suggestion, answer and signature, kept for
            reference.
          </p>
        </div>
        <CaretDown
          size={18}
          weight="bold"
          aria-hidden="true"
          className="shrink-0 text-ink-muted transition-transform group-open:rotate-180"
        />
      </summary>
      <ol className="border-t border-surface-border p-6 sm:p-8">
        {events.map((event, i) => (
          <Event
            key={event.key}
            event={event}
            last={i === events.length - 1}
            changes={changes}
            side={side}
            partnerName={partnerName}
            agencyName={agencyName}
          />
        ))}
      </ol>
    </details>
  );
}
