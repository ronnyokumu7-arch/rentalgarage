// src/lib/partner-contract/changes.ts
// Suggested wording changes: how sections are found, what changed between versions, and how a change reads.
import type { BadgeVariant } from "@/components/ui/Badge";
import type { ClauseChange, ClauseChangeAction, ContractClause } from "./types";

export type RefClause = Required<ContractClause>;

/** Every section with a ref; older contracts get their position, like the backend. */
export const withRefs = (clauses: ContractClause[]): RefClause[] =>
  clauses.map((c, i) => ({ ref: c.ref || `#${i + 1}`, title: c.title, content: c.content }));

export interface VersionDiffItem {
  kind: "changed" | "added" | "removed";
  key: string;
  before: RefClause | null;
  after: RefClause | null;
}

/** What changed from one version's sections to the next, in the new version's order (removed ones last). */
export function versionDiff(beforeClauses: ContractClause[], afterClauses: ContractClause[]): VersionDiffItem[] {
  const before = withRefs(beforeClauses);
  const after = withRefs(afterClauses);
  // Older versions had no refs: fall back to matching by title.
  const usesRefs = beforeClauses.every((c) => c.ref) && afterClauses.every((c) => c.ref);
  const keyOf = (c: RefClause) => (usesRefs ? c.ref : c.title);
  const old = new Map(before.map((c) => [keyOf(c), c]));
  const seen = new Set<string>();
  const items: VersionDiffItem[] = [];
  for (const c of after) {
    const key = keyOf(c);
    const prev = old.get(key) ?? null;
    seen.add(key);
    if (!prev) items.push({ kind: "added", key, before: null, after: c });
    else if (prev.title !== c.title || prev.content !== c.content) items.push({ kind: "changed", key, before: prev, after: c });
  }
  for (const c of before) {
    if (!seen.has(keyOf(c))) items.push({ kind: "removed", key: keyOf(c), before: c, after: null });
  }
  return items;
}

export const ACTION_LABEL: Record<ClauseChangeAction, string> = {
  edit: "New wording",
  add: "New section",
  remove: "Remove section",
};

/** The section a change is about. */
export const changeSubject = (c: Pick<ClauseChange, "action" | "old_title" | "new_title">) =>
  (c.action === "add" ? c.new_title : c.old_title) ?? "";

type Label = { label: string; variant: BadgeVariant };

/** How a change's state reads. `side` is who is looking. */
export function changeStatus(c: ClauseChange, side: "agency" | "partner"): Label {
  if (c.applied_in_reference) return { label: `Signed in ${c.applied_in_reference}`, variant: "success" };
  if (c.waiting_for_addendum) return { label: "Waiting for an add-on", variant: "info" };
  if (c.applied_version) return { label: `In version ${c.applied_version}`, variant: "success" };
  switch (c.status) {
    case "open":
      return side === "agency" ? { label: "Needs your answer", variant: "warning" } : { label: "Waiting for an answer", variant: "warning" };
    case "accepted":
      return c.proposed_by === "agency" && side === "agency"
        ? { label: "Goes in the next version", variant: "info" }
        : { label: "Accepted", variant: "success" };
    case "declined":
      return { label: "Declined", variant: "danger" };
    case "countered":
      return { label: side === "agency" ? "You replied" : "Agency replied", variant: "info" };
    default:
      return { label: "Withdrawn", variant: "neutral" };
  }
}

export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
