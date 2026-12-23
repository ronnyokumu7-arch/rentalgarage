// src/app/partner/contract/[id]/page.tsx
// One contract: read it in full, then sign it or suggest changes. A signed contract can take
// suggestions too; accepted ones come back in an add-on to sign.
"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Signature } from "@phosphor-icons/react";
import StatusBadge from "@/components/ui/StatusBadge";
import EmptyState from "@/components/ui/EmptyState";
import SkeletonCard from "@/components/ui/SkeletonCard";
import AddSectionFooter from "@/components/partner-contract/AddSectionFooter";
import ClauseSuggestSlot from "@/components/partner-contract/ClauseSuggestSlot";
import ContractDocument from "@/components/partner-contract/ContractDocument";
import SlotMarker from "@/components/partner-contract/SlotMarker";
import ContractHistory from "@/components/partner-contract/ContractHistory";
import VersionChanges from "@/components/partner-contract/VersionChanges";
import FormAlert from "@/components/auth/FormAlert";
import PartnerContractPanel from "@/components/partner/contract/PartnerContractPanel";
import PartnerSuggestionsCard from "@/components/partner/contract/PartnerSuggestionsCard";
import SuggestionDraftPanel from "@/components/partner/contract/SuggestionDraftPanel";
import PortalRetry from "@/components/partner/shared/PortalRetry";
import { usePartnerAuth } from "@/context/PartnerAuthProvider";
import { usePortalContract } from "@/hooks/partner/portal/usePortalContract";
import { useContractFiles, usePortalContracts } from "@/hooks/partner/portal/usePortalContracts";
import { useContractWording } from "@/hooks/partner/portal/useContractWording";
import { useSuggestionDraft } from "@/hooks/partner/portal/useSuggestionDraft";
import { ACTION_LABEL } from "@/lib/partner-contract/changes";
import { currentChanges } from "@/lib/partner-contract/history";
import { PARTNER_CONTRACT_STATUS, signedContract } from "@/lib/partner-contract/format";

export default function PartnerContractPage() {
  const id = Number(useParams<{ id: string }>().id);
  const { partner } = usePartnerAuth();
  const care = usePortalContract(id);
  const files = useContractFiles();
  const { contract } = care;
  const notFound = contract.isError && (contract.error as { response?: { status?: number } })?.response?.status === 404;
  const data = contract.data;
  const list = usePortalContracts();
  const [suggesting, setSuggesting] = useState(false);
  const draft = useSuggestionDraft();
  const wording = useContractWording(data, suggesting);

  const ours = data?.kind === "contract" && data.method === "digital" && Boolean(data.terms);
  const beforeSigning = ours && data?.status === "sent";
  const afterSigning = ours && data?.status === "signed" && signedContract(list.contracts)?.id === data?.id;
  const suggestClauses = suggesting && data?.status === "signed" ? wording.signedWording?.clauses : undefined;

  const stop = () => {
    draft.reset();
    setSuggesting(false);
  };
  const send = async (note: string) => {
    const done = beforeSigning ? await care.askForChanges(note, draft.inputs()) : await wording.suggest(draft.inputs());
    if (done) stop();
  };

  return (
    <div className="space-y-6 pb-10">
      <Link
        href="/partner/contract"
        className="group inline-flex items-center gap-2 text-sm font-semibold text-ink-muted transition-colors hover:text-primary"
      >
        <ArrowLeft
          size={16}
          weight="bold"
          aria-hidden="true"
          className="transition-transform group-hover:-translate-x-0.5"
        />
        Contract
      </Link>

      {contract.isPending ? (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <SkeletonCard variant="card" rows={8} className="xl:col-span-2" />
          <SkeletonCard variant="card" rows={4} />
        </div>
      ) : notFound || (data && !data.terms) ? (
        <div className="rounded-ui border border-surface-border bg-surface">
          <EmptyState
            icon={Signature}
            title={notFound ? "Contract not found" : "This contract was signed on paper"}
            description={
              notFound
                ? "We couldn't find this contract on your account."
                : "Open the signed copy from your Contract page."
            }
          />
        </div>
      ) : contract.isError || !data || !data.terms ? (
        <PortalRetry what="this contract" onRetry={() => void contract.refetch()} />
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3">
          <div className="min-w-0 space-y-6 xl:col-span-2">
            {data.version > 1 && wording.previous && data.status !== "signed" && data.status !== "cancelled" && (
              <VersionChanges
                version={data.version}
                previous={wording.previous.terms.clauses}
                current={data.terms.clauses}
                changes={wording.changes}
                side="partner"
                partnerName={partner?.full_name ?? ""}
                agencyName={data.terms.agency.name}
              />
            )}
            {!suggesting && (
              <PartnerSuggestionsCard
                changes={currentChanges(wording.changes, data)}
                partnerName={partner?.full_name ?? ""}
                agencyName={data.terms.agency.name}
                signed={data.status === "signed"}
              />
            )}
            <ContractDocument
              terms={data.terms}
              contract={data}
              badge={
                <StatusBadge
                  label={PARTNER_CONTRACT_STATUS[data.status].label}
                  tone={PARTNER_CONTRACT_STATUS[data.status].tone}
                  dot={false}
                />
              }
              clauses={suggestClauses}
              clausesNote={
                suggesting ? (
                  <FormAlert tone="info">
                    {data.status === "signed"
                      ? "This is the wording today, with any signed add-ons. Suggest new wording, take a section out, or add one."
                      : "Suggest new wording, take a section out, or add one. Nothing is sent until you press Send."}
                  </FormAlert>
                ) : wording.signedWording?.changed_since_signing ? (
                  <FormAlert tone="info">
                    Some sections have changed since signing. The add-ons you signed list each change.
                  </FormAlert>
                ) : undefined
              }
              clauseSlot={
                suggesting
                  ? (clause) => {
                      const d = draft.draftFor(clause.ref);
                      return (
                        <ClauseSuggestSlot
                          clause={clause}
                          open={draft.editing?.ref === clause.ref ? draft.editing.mode : null}
                          marker={
                            d && (
                              <SlotMarker
                                action={d.action}
                                label={`Your suggestion: ${ACTION_LABEL[d.action].toLowerCase()}`}
                                newTitle={d.title}
                                newContent={d.content}
                                undoLabel="Undo"
                                onUndo={() => draft.remove(d.key)}
                              />
                            )
                          }
                          reasonLabel="Why? (optional)"
                          reasonHint={`${data.terms?.agency.name ?? "Your agency"} reads this with your suggestion.`}
                          editLabel="Suggest new wording"
                          removeLabel="Ask to take it out"
                          onOpen={(mode) => draft.open(clause.ref, mode)}
                          onCancel={draft.close}
                          onSave={(mode, values) => draft.saveSection(clause, mode, values)}
                        />
                      );
                    }
                  : undefined
              }
              clausesFooter={
                suggesting ? (
                  <AddSectionFooter
                    open={draft.adding}
                    label="Suggest a new section"
                    reasonLabel="Why? (optional)"
                    onOpen={() => draft.setAdding(true)}
                    onCancel={() => draft.setAdding(false)}
                    onSave={draft.saveNew}
                  />
                ) : undefined
              }
            />
            {!suggesting && (
              <ContractHistory
                contract={data}
                versions={wording.versions}
                changes={wording.changes}
                side="partner"
                partnerName={partner?.full_name ?? ""}
                agencyName={data.terms.agency.name}
              />
            )}
          </div>
          <div className="min-w-0 space-y-6 xl:sticky xl:top-8">
            {suggesting ? (
              <SuggestionDraftPanel
                agencyName={data.terms.agency.name}
                drafts={draft.drafts}
                withNote={beforeSigning}
                sending={care.asking || wording.suggesting}
                onRemove={draft.remove}
                onSend={send}
                onStop={stop}
              />
            ) : (
              <PartnerContractPanel
                contract={data}
                partnerName={partner?.full_name ?? ""}
                agencyName={data.terms.agency.name}
                signing={care.signing}
                asking={care.asking}
                pdfBusy={files.isBusy("pdf", data.id)}
                onSign={care.sign}
                onAsk={care.askForChanges}
                onSuggest={beforeSigning || afterSigning ? () => setSuggesting(true) : undefined}
                onDownload={() => void files.downloadPdf(data)}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
