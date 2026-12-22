// src/hooks/agency-partners/useAgencyContractWording.ts
// A contract's wording on the agency side: the partner's suggestions and the answers, the agency's
// own wording for this partner, earlier versions, and the wording the next version (or add-on) will carry.
"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { agencyPartnerKeys, useAgencyPartnerScope } from "@/hooks/agency-partners/agencyPartnerKeys";
import { usePartnerAction } from "@/hooks/agency-partners/usePartnerAction";
import type { SlotMode } from "@/components/partner-contract/ClauseSuggestSlot";
import type { ClauseChangeValues } from "@/components/partner-contract/ClauseChangeForm";
import { agencyPartnersApi } from "@/lib/api/agencyPartners";
import type { RefClause } from "@/lib/partner-contract/changes";
import type { ClauseChange, PartnerContract } from "@/lib/partner-contract/types";

/** Contracts whose wording can still change: out for signature, or signed and backing the running partnership. */
export function wordingCanChange(contract: PartnerContract | null, liveSigned: boolean): boolean {
  if (!contract || contract.kind !== "contract" || contract.method !== "digital" || !contract.terms) return false;
  return contract.status === "sent" || contract.status === "changes_requested" || (contract.status === "signed" && liveSigned);
}

const isWaiting = (c: ClauseChange) => c.status === "accepted" && !c.applied_version && !c.applied_in_reference;

export function useAgencyContractWording(partnerId: number, contract: PartnerContract | null, open: boolean) {
  const { scope, ready } = useAgencyPartnerScope();
  const action = usePartnerAction(partnerId);
  const cid = contract?.id ?? 0;
  const digital = contract?.kind === "contract" && contract.method === "digital";
  const [editing, setEditing] = useState<{ ref: string; mode: SlotMode } | null>(null);
  const [adding, setAdding] = useState(false);

  const changes = useQuery({
    queryKey: agencyPartnerKeys.contractWording(scope, partnerId, cid, "changes"),
    queryFn: () => agencyPartnersApi.contractChanges(partnerId, cid),
    enabled: ready && digital,
  });
  const versions = useQuery({
    queryKey: agencyPartnerKeys.contractWording(scope, partnerId, cid, "versions"),
    queryFn: () => agencyPartnersApi.contractVersions(partnerId, cid),
    enabled: ready && digital && (contract?.version ?? 1) > 1,
  });
  const wording = useQuery({
    queryKey: agencyPartnerKeys.contractWording(scope, partnerId, cid, "wording"),
    queryFn: () => agencyPartnersApi.contractWording(partnerId, cid),
    enabled: ready && digital && open,
  });

  const list = changes.data ?? [];
  const round = contract?.version ?? 1;
  const signed = contract?.status === "signed";

  const saveSection = async (clause: RefClause, mode: SlotMode, values: ClauseChangeValues) => {
    const done = await action.submit(() =>
      agencyPartnersApi.addContractChange(partnerId, cid, {
        action: mode,
        clause_ref: clause.ref,
        title: mode === "remove" ? undefined : values.title,
        content: mode === "remove" ? undefined : values.content,
        reason: values.reason || undefined,
      }),
    );
    if (done) setEditing(null);
  };

  const saveNew = async (values: ClauseChangeValues) => {
    const done = await action.submit(() =>
      agencyPartnersApi.addContractChange(partnerId, cid, { action: "add", ...values, reason: values.reason || undefined }),
    );
    if (done) setAdding(false);
  };

  /** Reply to a suggestion with the agency's own wording (same section, or a new section for an added one). */
  const reply = (change: ClauseChange, values: ClauseChangeValues) =>
    action.submit(() =>
      agencyPartnersApi.addContractChange(partnerId, cid, {
        action: change.action === "add" ? "add" : "edit",
        clause_ref: change.action === "add" ? null : change.clause_ref,
        title: values.title,
        content: values.content,
        reason: values.reason || undefined,
        replaces_id: change.id,
      }),
    );

  return {
    changes: list,
    loading: changes.isPending && digital,
    /** Partner suggestions still waiting for an answer. */
    open: list.filter((c) => c.status === "open"),
    /** This round's answers and the agency's own changes, not yet sent (or, signed, not yet in an add-on). */
    answered: list.filter(
      (c) => c.status !== "open" && c.status !== "withdrawn" && (signed ? !c.applied_in_reference : c.round === round && !c.applied_version),
    ),
    /** Settled: in a version or signed add-on, or declined in an earlier round. */
    settled: list.filter(
      (c) => c.status !== "open" && c.status !== "withdrawn" && (signed ? Boolean(c.applied_in_reference) : c.round !== round || Boolean(c.applied_version)),
    ),
    unsent: list.filter(isWaiting).length,
    previous: versions.data?.[versions.data.length - 1] ?? null,
    draftClauses: wording.data?.clauses,
    editing,
    openEditor: (ref: string, mode: SlotMode) => {
      setAdding(false);
      setEditing({ ref, mode });
    },
    closeEditor: () => setEditing(null),
    adding,
    setAdding: (on: boolean) => {
      setEditing(null);
      setAdding(on);
    },
    saveSection,
    saveNew,
    reply,
    accept: (change: ClauseChange) =>
      action.submit(() => agencyPartnersApi.answerContractChange(partnerId, cid, change.id, "accept")),
    decline: (change: ClauseChange, reason: string) =>
      action.submit(() => agencyPartnersApi.answerContractChange(partnerId, cid, change.id, "decline", reason)),
    undo: (change: ClauseChange) => action.submit(() => agencyPartnersApi.undoContractChange(partnerId, cid, change.id)),
    busy: action.submitting,
    error: action.error,
  };
}
