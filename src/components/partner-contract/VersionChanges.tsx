// src/components/partner-contract/VersionChanges.tsx
// Before signing: what changed in the newest version and why, in one card. Once the contract is
// signed this card goes away; the same detail stays in the contract history.
import { ClockCounterClockwise } from "@phosphor-icons/react";
import { plural } from "@/lib/partner-contract/changes";
import { declinedBefore, explainVersion } from "@/lib/partner-contract/history";
import VersionChangeList, { type VersionChangeListProps } from "./VersionChangeList";

export default function VersionChanges(props: VersionChangeListProps) {
  const { version, previous, current, changes } = props;
  const changed = explainVersion(previous, current, changes, version).length;
  const declined = declinedBefore(changes, version).length;
  const summary = [
    changed === 0
      ? `The wording is the same as version ${version - 1}`
      : `${plural(changed, "section", "sections")} changed`,
    declined > 0 ? `${plural(declined, "suggestion", "suggestions")} not taken` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <section className="min-w-0 space-y-4 rounded-ui border border-surface-border bg-surface p-6 shadow-card sm:p-8">
      <header className="flex items-start gap-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-ui bg-primary-subtle text-primary">
          <ClockCounterClockwise size={20} weight="duotone" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <h2 className="text-base font-bold text-ink-primary">What changed in version {version}</h2>
          <p className="mt-0.5 text-sm text-ink-muted">{summary}.</p>
        </div>
      </header>
      {(changed > 0 || declined > 0) && <VersionChangeList {...props} />}
    </section>
  );
}
