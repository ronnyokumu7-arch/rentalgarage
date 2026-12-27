// src/app/dashboard/partners/[id]/contract/[contractId]/page.tsx
// One partner contract: the frozen wording, the partner's suggested changes and the agency's answers,
// and what to do next (change wording, send the next version, countersign, download).
"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { Signature } from "@phosphor-icons/react";
import BackToPartner from "@/components/agency-partners/contract/BackToPartner";
import ContractActionsPanel from "@/components/agency-partners/contract/ContractActionsPanel";
import SuggestionsCard from "@/components/agency-partners/contract/SuggestionsCard";
import FormAlert from "@/components/auth/FormAlert";
import AddSectionFooter from "@/components/partner-contract/AddSectionFooter";
import ClauseSuggestSlot from "@/components/partner-contract/ClauseSuggestSlot";
import ContractHistory from "@/components/partner-contract/ContractHistory";
import VersionChanges from "@/components/partner-contract/VersionChanges";
import PartnerDialogs from "@/components/agency-partners/dialogs/PartnerDialogs";
import PartnersGate from "@/components/agency-partners/shared/PartnersGate";
import ContractDocument from "@/components/partner-contract/ContractDocument";
import StatusBadge from "@/components/ui/StatusBadge";
import EmptyState from "@/components/ui/EmptyState";
import SkeletonCard from "@/components/ui/SkeletonCard";
import { useAuth } from "@/context/auth-context";
import { useSetPageHeader } from "@/context/page-header-context";
import { useAgencyContract } from "@/hooks/agency-partners/useAgencyContract";
import { useAgencyContractWording, wordingCanChange } from "@/hooks/agency-partners/useAgencyContractWording";
import { useAgencyPartner } from "@/hooks/agency-partners/useAgencyPartner";
import { usePartnerDialogs } from "@/hooks/agency-partners/usePartnerDialogs";
import { partnerPath } from "@/lib/agency-partners/format";
import { AGENCY_CONTRACT_STATUS, signedContract } from "@/lib/partner-contract/format";
import { shortName } from "@/lib/person-name";

export default function AgencyContractPage() {
  const params = useParams<{ id: string; contractId: string }>();
  const partnerId = Number(params.id);
  const { user } = useAuth();
  const { detail, notFound, failed, retry, isAdmin, ready } = useAgencyPartner(partnerId);
  const view = useAgencyContract(partnerId, Number(params.contractId));
  const dialogs = usePartnerDialogs();
  const { contract } = view;
  const [changingWording, setChangingWording] = useState(false);
  const liveSigned = detail?.agreement?.status === "active" && signedContract(view.contracts)?.id === contract?.id;
  const canChange = wordingCanChange(contract, liveSigned);
  const editing = changingWording && canChange;
  const wording = useAgencyContractWording(partnerId, contract, editing);

  useSetPageHeader(contract?.reference ?? "Contract", shortName(detail?.partner.full_name) || "Partner");

  if (ready && !isAdmin) return <PartnersGate reason="not-admin" />;
  if (notFound) return <PartnersGate reason="not-found" />;
  if (failed) return <PartnersGate reason="failed" onRetry={() => retry()} />;
  if (!detail || view.loading) return <SkeletonCard variant="card" rows={8} />;

  const live = detail.agreement?.status === "active";
  const status = contract ? AGENCY_CONTRACT_STATUS[contract.status] : null;

  return (
    <div className="space-y-6 pb-10">
      <BackToPartner href={partnerPath(partnerId)} name={detail.partner.full_name} />
      {!contract || !contract.terms || contract.method === "paper" ? (
        <div className="rounded-ui border border-surface-border bg-surface">
          <EmptyState
            icon={Signature}
            title="Contract not found"
            description="This contract doesn't exist, or it's a paper copy. Open it from the partner's page."
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3">
          <div className="min-w-0 space-y-6 xl:col-span-2">
            <SuggestionsCard
              partnerName={detail.partner.full_name}
              agencyName={contract.terms.agency.name}
              signed={contract.status === "signed"}
              open={canChange ? wording.open : []}
              answered={wording.answered}
              busy={wording.busy}
              error={wording.error}
              onAccept={wording.accept}
              onDecline={wording.decline}
              onReply={wording.reply}
              onUndo={wording.undo}
            />
            {contract.version > 1 &&
              wording.previous &&
              contract.status !== "signed" &&
              contract.status !== "cancelled" && (
                <VersionChanges
                  version={contract.version}
                  previous={wording.previous.terms.clauses}
                  current={contract.terms.clauses}
                  changes={wording.changes}
                  side="agency"
                  partnerName={detail.partner.full_name}
                  agencyName={contract.terms.agency.name}
                />
              )}
            <ContractDocument
              terms={contract.terms}
              contract={contract}
              badge={status && <StatusBadge label={status.label} tone={status.tone} />}
              clauses={editing ? wording.draftClauses : undefined}
              clausesNote={
                editing ? (
                  <FormAlert tone="info">
                    {contract.status === "signed"
                      ? `The wording after the next add-on. Changes here are for ${detail.partner.full_name} only and apply once you both sign the add-on.`
                      : `The wording of the next version. Changes here are for ${detail.partner.full_name} only; your standard wording stays as it is.`}
                  </FormAlert>
                ) : undefined
              }
              clauseSlot={
                editing
                  ? (clause) => (
                      <ClauseSuggestSlot
                        clause={clause}
                        open={wording.editing?.ref === clause.ref ? wording.editing.mode : null}
                        busy={wording.busy}
                        reasonLabel="A note for the partner (optional)"
                        reasonHint="They see it next to the change."
                        editLabel="Change wording"
                        removeLabel="Take it out"
                        onOpen={(mode) => wording.openEditor(clause.ref, mode)}
                        onCancel={wording.closeEditor}
                        onSave={(mode, values) => wording.saveSection(clause, mode, values)}
                      />
                    )
                  : undefined
              }
              clausesFooter={
                editing ? (
                  <AddSectionFooter
                    open={wording.adding}
                    label="Add a section"
                    reasonLabel="A note for the partner (optional)"
                    busy={wording.busy}
                    onOpen={() => wording.setAdding(true)}
                    onCancel={() => wording.setAdding(false)}
                    onSave={wording.saveNew}
                  />
                ) : undefined
              }
            />
            {!editing && (
              <ContractHistory
                contract={contract}
                versions={wording.versions}
                changes={wording.changes}
                side="agency"
                partnerName={detail.partner.full_name}
                agencyName={contract.terms.agency.name}
              />
            )}
          </div>
          <div className="min-w-0 xl:sticky xl:top-8">
            <ContractActionsPanel
              contract={contract}
              partnerName={detail.partner.full_name}
              partnerHref={partnerPath(partnerId)}
              signerName={user?.full_name ?? ""}
              live={live}
              startsOn={view.startsOn}
              onStartsOn={view.setStartsOn}
              lease={view.lease}
              onLease={view.setLease}
              leaseStart={view.leaseStart(live)}
              leaseError={view.fieldErrors.lease_months}
              submitting={view.submitting}
              error={view.error}
              dateError={view.fieldErrors.starts_on}
              pdfBusy={view.isBusy("pdf", contract.id)}
              onResend={() => void view.resend(live)}
              onCountersign={view.countersign}
              onDownload={() => void view.downloadPdf(contract)}
              onCancel={() => dialogs.open({ kind: "cancelContract", contract })}
              unanswered={wording.open.length}
              unsent={wording.unsent}
              onEditWording={canChange ? () => setChangingWording((on) => !on) : undefined}
              editingWording={editing}
              addendumHref={liveSigned ? `${partnerPath(partnerId)}/contract/addendum` : undefined}
            />
          </div>
        </div>
      )}
      <PartnerDialogs detail={detail} dialogs={dialogs} />
    </div>
  );
}
