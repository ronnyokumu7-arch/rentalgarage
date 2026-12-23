// src/components/partner-contract/ContractDocument.tsx
// A contract, add-on or notice as both sides read it: parties, key terms, cars and rates, clauses, signatures.
// Shared by the agency dashboard and the partner portal; it only ever shows the frozen wording.
import { CalendarCheck, CalendarX, Fingerprint, Handshake, LinkSimple, Wallet } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { withRefs, type RefClause } from "@/lib/partner-contract/changes";
import { contractDay, contractMoment } from "@/lib/partner-contract/format";
import type { ContractClause, ContractTerms, PartnerContract } from "@/lib/partner-contract/types";
import ClauseDiff from "./ClauseDiff";
import ContractCarSections, { SectionTitle } from "./ContractCarSections";

interface Props {
  terms: ContractTerms;
  /** Leave out for a preview that hasn't been sent yet. */
  contract?: PartnerContract;
  /** Shown above the title, e.g. a status badge. */
  badge?: ReactNode;
  /** Show these sections instead of the frozen ones (e.g. today's wording, to suggest changes on). */
  clauses?: ContractClause[];
  /** A note above the sections, e.g. "Suggesting changes". */
  clausesNote?: ReactNode;
  /** Under each section: actions or an editor (suggesting changes). */
  clauseSlot?: (clause: RefClause, index: number) => ReactNode;
  /** After the last section, e.g. "Suggest a new section". */
  clausesFooter?: ReactNode;
}

function Party({ role, name, lines }: { role: string; name: string; lines: (string | null)[] }) {
  return (
    <div className="min-w-0 rounded-ui border border-surface-border bg-surface-hover px-5 py-4">
      <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">{role}</p>
      <p className="mt-1 truncate text-base font-bold text-ink-primary">{name}</p>
      {lines.filter(Boolean).map((line) => (
        <p key={line} className="truncate text-sm text-ink-muted">
          {line}
        </p>
      ))}
    </div>
  );
}

function KeyTerm({ icon: TermIcon, label, value }: { icon: typeof CalendarCheck; label: string; value: string }) {
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-ui border border-surface-border px-5 py-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-ui bg-primary-subtle text-primary">
        <TermIcon size={18} weight="duotone" aria-hidden="true" />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">{label}</p>
        <p className="text-sm font-bold text-ink-primary">{value}</p>
      </div>
    </div>
  );
}

function Signature({ who, name, at }: { who: string; name: string | null; at: string | null }) {
  return (
    <div className="min-w-0 rounded-ui border border-surface-border px-5 py-4">
      <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">{who}</p>
      {name ? (
        <>
          <p className="mt-2 truncate font-serif text-lg font-semibold italic text-ink-primary">{name}</p>
          <p className="text-xs text-ink-muted">Signed {contractMoment(at)}</p>
        </>
      ) : (
        <>
          <div className="mt-6 border-b border-dashed border-surface-border" />
          <p className="mt-2 text-xs text-ink-subtle">Not signed yet</p>
        </>
      )}
    </div>
  );
}

function KeyTerms({ terms, contract }: { terms: ContractTerms; contract?: PartnerContract }) {
  const kind = terms.kind ?? "contract";
  if (kind === "contract") {
    return (
      <>
        <KeyTerm icon={CalendarCheck} label="Starts on" value={contractDay(terms.starts_on)} />
        {terms.ends_on && (
          <KeyTerm
            icon={CalendarX}
            label="Lease"
            value={`${terms.lease_months ?? ""} ${terms.lease_months === 1 ? "month" : "months"} · ends ${contractDay(terms.ends_on)}`.trim()}
          />
        )}
        <KeyTerm icon={Wallet} label="Payday" value={terms.payday ?? "—"} />
      </>
    );
  }
  const signed = contract?.status === "signed";
  return (
    <>
      <KeyTerm icon={LinkSimple} label="Changes contract" value={terms.parent_reference ?? "—"} />
      {kind === "notice" ? (
        <KeyTerm icon={CalendarCheck} label="Date" value={contractDay(terms.starts_on)} />
      ) : (
        <KeyTerm
          icon={CalendarCheck}
          label="Takes effect"
          value={
            signed && contract?.agency_signed_at ? contractMoment(contract.agency_signed_at) : "Once both sides sign"
          }
        />
      )}
    </>
  );
}

function WordingChanges({ terms }: { terms: ContractTerms }) {
  const changes = terms.clause_changes ?? [];
  if (changes.length === 0) return null;
  return (
    <section className="space-y-3">
      <SectionTitle>Wording changes to {terms.parent_reference ?? "the contract"}</SectionTitle>
      <div className="space-y-3">
        {changes.map((c) => (
          <ClauseDiff
            key={c.change_id}
            action={c.action}
            oldTitle={c.old_title}
            oldContent={c.old_content}
            newTitle={c.new_title}
            newContent={c.new_content}
          />
        ))}
      </div>
    </section>
  );
}

export default function ContractDocument({
  terms,
  contract,
  badge,
  clauses,
  clausesNote,
  clauseSlot,
  clausesFooter,
}: Props) {
  const { agency, partner } = terms;
  const kind = terms.kind ?? "contract";
  const sections = withRefs(clauses ?? terms.clauses);
  return (
    <article className="min-w-0 overflow-hidden rounded-ui border border-surface-border bg-surface shadow-card">
      <header className="border-b border-surface-border px-6 py-6 sm:px-10 sm:py-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-ui bg-primary-subtle text-primary">
              <Handshake size={24} weight="duotone" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="text-xl font-bold text-ink-primary sm:text-2xl">{terms.title}</h2>
              <p className="mt-0.5 text-sm text-ink-muted">
                {agency.name} and {partner.name}
              </p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            {badge}
            {contract && (
              <span className="text-xs font-semibold tabular-nums text-ink-subtle">{contract.reference}</span>
            )}
          </div>
        </div>
      </header>

      <div className="space-y-8 px-6 py-6 sm:px-10 sm:py-8">
        <section className="space-y-3">
          <SectionTitle>The parties</SectionTitle>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <Party role="The Agency" name={agency.name} lines={[agency.address, agency.phone, agency.email]} />
            <Party
              role="The Partner (car owner)"
              name={partner.name}
              lines={[partner.id_number ? `ID ${partner.id_number}` : null, partner.phone, partner.email]}
            />
          </div>
        </section>

        <section className="space-y-3">
          <SectionTitle>Key terms</SectionTitle>
          <div
            className={`grid grid-cols-1 gap-3 ${kind === "contract" && terms.ends_on ? "md:grid-cols-3" : "md:grid-cols-2"}`}
          >
            <KeyTerms terms={terms} contract={contract} />
          </div>
        </section>

        <ContractCarSections terms={terms} kind={kind} />

        <WordingChanges terms={terms} />

        <section className="space-y-4">
          <SectionTitle>{kind === "notice" ? "The notice" : "The agreement"}</SectionTitle>
          {clausesNote}
          <ol className="space-y-5">
            {sections.map((clause, i) => (
              <li key={clause.ref} className="flex gap-4">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-hover text-xs font-bold tabular-nums text-ink-secondary">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1 pt-0.5">
                  <h4 className="text-sm font-bold text-ink-primary">{clause.title}</h4>
                  <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-ink-secondary">
                    {clause.content}
                  </p>
                  {clauseSlot?.(clause, i)}
                </div>
              </li>
            ))}
          </ol>
          {clausesFooter}
        </section>

        {kind === "notice" ? (
          <p className="rounded-ui border border-surface-border bg-surface-hover px-5 py-4 text-sm text-ink-secondary">
            Recorded by {contract?.agency_signer_name ?? agency.name} on {contractMoment(contract?.agency_signed_at)}. A
            notice needs no signature.
          </p>
        ) : (
          <section className="space-y-3">
            <SectionTitle>Signatures</SectionTitle>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <Signature
                who="For the Partner"
                name={contract?.partner_signer_name ?? null}
                at={contract?.partner_signed_at ?? null}
              />
              <Signature
                who={`For ${agency.name}`}
                name={contract?.agency_signer_name ?? null}
                at={contract?.agency_signed_at ?? null}
              />
            </div>
          </section>
        )}
      </div>

      {contract?.fingerprint && (
        <footer className="flex items-center gap-2 border-t border-surface-border bg-surface-hover px-6 py-4 text-xs text-ink-muted sm:px-10">
          <Fingerprint size={16} aria-hidden="true" className="shrink-0" />
          <span>
            Fingerprint <span className="font-mono font-semibold text-ink-secondary">{contract.fingerprint}</span>. Any
            change to the wording changes it.
          </span>
        </footer>
      )}
    </article>
  );
}
