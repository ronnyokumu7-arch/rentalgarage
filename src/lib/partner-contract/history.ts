// src/lib/partner-contract/history.ts
// What belongs at the top of a contract page right now, why each section changed between versions,
// and the contract's full story for the folded history. Nothing is ever deleted: settled items
// only move from the top of the page into the history.
import { changeStatus, changeSubject, versionDiff, type VersionDiffItem } from "./changes";
import type { ClauseChange, ContractClause, ContractVersion, PartnerContract } from "./types";

export type Side = "agency" | "partner";

/** After signing, a declined suggestion stays at the top this long so its reason is seen. */
const RECENT_DECLINE_DAYS = 30;
const DAY_MS = 86_400_000;

const isSigned = (c: Pick<PartnerContract, "status">) => c.status === "signed";

/**
 * Suggestions and changes that still matter now.
 * Before signing: this round's, until a new version carries them.
 * After signing: waiting for an answer or an add-on, or declined in the last 30 days. Anything from
 * an earlier round or already carried by a version was settled before signing.
 */
export function currentChanges(changes: ClauseChange[], contract: PartnerContract, now = Date.now()): ClauseChange[] {
  if (contract.status === "cancelled") return [];
  const byId = new Map(changes.map((c) => [c.id, c]));
  return changes.filter((c) => {
    if (c.status === "withdrawn") return false;
    if (!isSigned(contract)) return c.round === contract.version && !c.applied_version;
    if (c.applied_version || c.round < contract.version) return false;
    switch (c.status) {
      case "open":
        return true;
      case "accepted":
        return !c.applied_in_reference;
      case "countered": {
        const reply = c.replaced_by_id ? byId.get(c.replaced_by_id) : undefined;
        return !reply || (!reply.applied_in_reference && reply.status !== "withdrawn");
      }
      case "declined":
        return Boolean(c.answered_at) && now - Date.parse(c.answered_at as string) < RECENT_DECLINE_DAYS * DAY_MS;
      default:
        return false;
    }
  });
}

export interface ExplainedChange extends VersionDiffItem {
  /** The change that made it, if it came through a suggestion or the agency's own edit. */
  change: ClauseChange | null;
  /** The partner's suggestion the agency answered with its own wording. */
  suggestion: ClauseChange | null;
}

/** Each section that differs between two versions, with the change that made it. */
export function explainVersion(
  previous: ContractClause[],
  current: ContractClause[],
  changes: ClauseChange[],
  version: number
): ExplainedChange[] {
  const applied = changes.filter((c) => c.applied_version === version);
  return versionDiff(previous, current).map((item) => {
    const change =
      applied.find((c) =>
        item.kind === "added" ? item.after?.ref === `p${c.id}` : c.action !== "add" && c.clause_ref === item.key
      ) ?? null;
    const suggestion =
      change?.proposed_by === "agency"
        ? (changes.find((s) => s.replaced_by_id === change.id && s.proposed_by === "partner") ?? null)
        : null;
    return { ...item, change, suggestion };
  });
}

/** Suggestions on the version before `version` that were declined, so they're shown as "not changed". */
export const declinedBefore = (changes: ClauseChange[], version: number) =>
  changes.filter((c) => c.status === "declined" && c.round === version - 1);

/** "You" when the viewer made it, otherwise the other side's name. */
export function who(by: ClauseChange["proposed_by"], side: Side, partnerName: string, agencyName: string): string {
  if (by === side) return "You";
  return by === "partner" ? partnerName : agencyName;
}

/** `: “reason”.` (no second full stop when the reason already ends a sentence), or just `.` */
const quoted = (text: string | null) => (text ? `: “${text}”${/[.!?]$/.test(text.trim()) ? "" : "."}` : ".");

/** One line saying why a section changed. Empty when no suggestion or edit explains it. */
export function whyLine(item: ExplainedChange, side: Side, partnerName: string, agencyName: string): string {
  const { change, suggestion } = item;
  if (!change) return "";
  const agency = who("agency", side, partnerName, agencyName);
  if (suggestion) {
    return `${who("partner", side, partnerName, agencyName)} suggested a change${quoted(suggestion.reason)} ${agency} answered with this wording${quoted(change.reason)}`;
  }
  if (change.proposed_by === "partner") {
    return `${who("partner", side, partnerName, agencyName)} suggested this${quoted(change.reason)} Accepted by ${agency === "You" ? "you" : agency}.`;
  }
  return `${agency} changed this${quoted(change.reason)}`;
}

// ── History timeline ────────────────────────────────────────────────────────

export interface HistoryEvent {
  key: string;
  at: string;
  title: string;
  detail?: string;
  tone: "neutral" | "primary" | "success" | "danger";
  /** Versions after the first: what changed in them. */
  version?: { number: number; previous: ContractClause[]; current: ContractClause[] };
  /** Suggestions shown in full: the last round before signing, or one answered after signing. */
  changes?: ClauseChange[];
}

const sentTitle = (v: number) => (v === 1 ? "Sent for signing" : `Version ${v} sent`);

/** The contract's story, oldest first. Items still shown at the top of the page are left out. */
export function contractHistory(
  contract: PartnerContract,
  versions: ContractVersion[],
  changes: ClauseChange[],
  side: Side,
  partnerName: string,
  agencyName: string,
  now = Date.now()
): HistoryEvent[] {
  const events: HistoryEvent[] = [];
  const terms = (v: number) =>
    v === contract.version ? contract.terms?.clauses : versions.find((x) => x.version === v)?.terms.clauses;
  const partner = who("partner", side, partnerName, agencyName);
  const currentIds = new Set(currentChanges(changes, contract, now).map((c) => c.id));

  for (let v = 1; v <= contract.version; v += 1) {
    const sentAt = v === contract.version ? contract.sent_at : versions.find((x) => x.version === v)?.sent_at;
    const before = v > 1 ? terms(v - 1) : undefined;
    const after = terms(v);
    events.push({
      key: `v${v}`,
      at: sentAt ?? contract.created_at,
      title: sentTitle(v),
      tone: "primary",
      version: v > 1 && before && after ? { number: v, previous: before, current: after } : undefined,
    });
    // Suggestions made on this version before the next one went out (or before signing).
    const round = changes.filter((c) => c.round === v && c.proposed_by === "partner" && c.status !== "withdrawn");
    const beforeSigning = round.filter(
      (c) => !contract.partner_signed_at || Date.parse(c.created_at) < Date.parse(contract.partner_signed_at)
    );
    if (beforeSigning.length > 0) {
      const first = beforeSigning.reduce((a, b) => (a.created_at < b.created_at ? a : b));
      const n = beforeSigning.length;
      events.push({
        key: `ask${v}`,
        at: first.created_at,
        title: `${partner} asked for ${n === 1 ? "a change" : `${n} changes`}`,
        detail: v < contract.version ? `Answered in version ${v + 1}.` : undefined,
        tone: "neutral",
        // No later version explains the last round, so show its suggestions here (unless still at the top).
        changes: v === contract.version ? beforeSigning.filter((c) => !currentIds.has(c.id)) : undefined,
      });
    }
  }

  if (contract.partner_signed_at) {
    events.push({
      key: "partner-signed",
      at: contract.partner_signed_at,
      title: `Signed by ${contract.partner_signer_name ?? partnerName}`,
      tone: "success",
    });
  }
  if (contract.agency_signed_at) {
    events.push({
      key: "agency-signed",
      at: contract.agency_signed_at,
      title: `Countersigned by ${contract.agency_signer_name ?? agencyName}`,
      detail: "Signed by both sides.",
      tone: "success",
    });
  }

  // After signing: each answered suggestion or change, once it's no longer at the top of the page.
  if (contract.partner_signed_at) {
    const signedAt = Date.parse(contract.partner_signed_at);
    for (const c of changes) {
      if (c.status === "withdrawn" || currentIds.has(c.id) || Date.parse(c.created_at) < signedAt) continue;
      events.push({
        key: `c${c.id}`,
        at: c.answered_at ?? c.created_at,
        title: `${changeSubject(c)} · ${changeStatus(c, side).label}`,
        detail: `${who(c.proposed_by, side, partnerName, agencyName)} ${c.proposed_by === "agency" ? "changed" : "suggested"} it.`,
        tone: c.status === "declined" ? "danger" : "neutral",
        changes: [c],
      });
    }
  }

  if (contract.cancelled_at) {
    events.push({
      key: "cancelled",
      at: contract.cancelled_at,
      title: "Cancelled",
      detail: contract.cancel_reason ?? undefined,
      tone: "danger",
    });
  }

  return events.sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
}
