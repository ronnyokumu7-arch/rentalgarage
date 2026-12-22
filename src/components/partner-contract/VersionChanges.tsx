// src/components/partner-contract/VersionChanges.tsx
// What changed in the wording from the previous version to this one, old next to new.
import { ClockCounterClockwise } from "@phosphor-icons/react";
import { plural, versionDiff } from "@/lib/partner-contract/changes";
import type { ContractClause } from "@/lib/partner-contract/types";
import ClauseDiff from "./ClauseDiff";

interface Props {
  version: number;
  previous: ContractClause[];
  current: ContractClause[];
}

export default function VersionChanges({ version, previous, current }: Props) {
  const items = versionDiff(previous, current);
  return (
    <section className="min-w-0 space-y-4 rounded-3xl border border-surface-border bg-surface p-6 shadow-card sm:p-8">
      <header className="flex items-start gap-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-subtle text-primary">
          <ClockCounterClockwise size={20} weight="duotone" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <h2 className="text-base font-bold text-ink-primary">What changed in version {version}</h2>
          <p className="mt-0.5 text-sm text-ink-muted">
            {items.length === 0
              ? `The wording is the same as version ${version - 1}.`
              : `${plural(items.length, "section", "sections")} differ from version ${version - 1}.`}
          </p>
        </div>
      </header>
      {items.length > 0 && (
        <div className="space-y-3">
          {items.map((item) => (
            <ClauseDiff
              key={`${item.kind}-${item.key}`}
              action={item.kind === "added" ? "add" : item.kind === "removed" ? "remove" : "edit"}
              oldTitle={item.before?.title}
              oldContent={item.before?.content}
              newTitle={item.after?.title}
              newContent={item.after?.content}
            />
          ))}
        </div>
      )}
    </section>
  );
}
