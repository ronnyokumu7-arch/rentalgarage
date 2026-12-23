// src/components/partner-contract/VersionChangeList.tsx
// What changed in one version, old next to new, each with the reason it changed;
// then the suggestions that were declined and so didn't change anything.
import { explainVersion, declinedBefore, whyLine, type Side } from "@/lib/partner-contract/history";
import type { ClauseChange, ContractClause } from "@/lib/partner-contract/types";
import ClauseChangeCard from "./ClauseChangeCard";
import ClauseDiff from "./ClauseDiff";

export interface VersionChangeListProps {
  version: number;
  previous: ContractClause[];
  current: ContractClause[];
  changes: ClauseChange[];
  side: Side;
  partnerName: string;
  agencyName: string;
}

export default function VersionChangeList({
  version,
  previous,
  current,
  changes,
  side,
  partnerName,
  agencyName,
}: VersionChangeListProps) {
  const items = explainVersion(previous, current, changes, version);
  const declined = declinedBefore(changes, version);
  return (
    <div className="space-y-3">
      {items.length === 0 && (
        <p className="text-sm text-ink-muted">The wording is the same as version {version - 1}.</p>
      )}
      {items.map((item) => {
        const why = whyLine(item, side, partnerName, agencyName);
        return (
          <div key={`${item.kind}-${item.key}`} className="space-y-2">
            <ClauseDiff
              action={item.kind === "added" ? "add" : item.kind === "removed" ? "remove" : "edit"}
              oldTitle={item.before?.title}
              oldContent={item.before?.content}
              newTitle={item.after?.title}
              newContent={item.after?.content}
            />
            {why && <p className="px-1 text-xs text-ink-muted">{why}</p>}
          </div>
        );
      })}
      {declined.length > 0 && (
        <div className="space-y-3 pt-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">Suggested but not changed</p>
          {declined.map((c) => (
            <ClauseChangeCard key={c.id} change={c} side={side} partnerName={partnerName} agencyName={agencyName} />
          ))}
        </div>
      )}
    </div>
  );
}
