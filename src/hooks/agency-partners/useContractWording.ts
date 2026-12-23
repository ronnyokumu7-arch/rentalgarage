// src/hooks/agency-partners/useContractWording.ts
// Edit the agency's contract wording locally, then save it in one go.
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { agencyPartnerKeys, useAgencyPartnerScope } from "@/hooks/agency-partners/agencyPartnerKeys";
import { usePartnerAction } from "@/hooks/agency-partners/usePartnerAction";
import { agencyPartnersApi } from "@/lib/api/agencyPartners";
import type { ContractTemplate, TemplateClause, TemplateClauseInput } from "@/lib/partner-contract/types";

export interface DraftClause extends TemplateClauseInput {
  /** Stable id for React lists and focus; not sent to the server. */
  uid: string;
  /** Which cars it's about (set by the server from the clause's key; not sent back). */
  applies_to?: TemplateClause["applies_to"];
}

let next = 0;
const uid = () => `c${++next}`;
const toDraft = (t: ContractTemplate): DraftClause[] =>
  t.clauses.map(({ key, title, content, is_active, applies_to }) => ({
    uid: uid(),
    key,
    title,
    content,
    is_active,
    applies_to,
  }));
const strip = (rows: DraftClause[]): TemplateClauseInput[] =>
  rows.map(({ key, title, content, is_active }) => ({ key, title: title.trim(), content: content.trim(), is_active }));

export function useContractWording() {
  const { scope, isAdmin } = useAgencyPartnerScope();
  const qc = useQueryClient();
  const action = usePartnerAction();
  const query = useQuery({
    queryKey: agencyPartnerKeys.contractTemplate(scope),
    queryFn: agencyPartnersApi.contractTemplate,
    enabled: isAdmin,
    refetchInterval: false, // don't pull the wording out from under someone editing it
  });
  const [draft, setDraft] = useState<DraftClause[] | null>(null);

  useEffect(() => {
    if (query.data && draft === null) setDraft(toDraft(query.data));
  }, [query.data, draft]);

  const defaults = useMemo(() => new Map((query.data?.defaults ?? []).map((d) => [d.key, d])), [query.data]);
  const saved = useMemo(() => (query.data ? JSON.stringify(strip(toDraft(query.data))) : ""), [query.data]);
  const dirty = draft !== null && JSON.stringify(strip(draft)) !== saved;
  const invalid = (draft ?? []).some((c) => c.title.trim().length < 2 || c.content.trim().length < 10);
  const noneOn = draft !== null && !draft.some((c) => c.is_active);

  const patch = useCallback((id: string, change: Partial<TemplateClauseInput>) => {
    setDraft((rows) => rows?.map((c) => (c.uid === id ? { ...c, ...change } : c)) ?? rows);
  }, []);

  const move = useCallback((id: string, by: -1 | 1) => {
    setDraft((rows) => {
      if (!rows) return rows;
      const i = rows.findIndex((c) => c.uid === id);
      const j = i + by;
      if (i < 0 || j < 0 || j >= rows.length) return rows;
      const copy = [...rows];
      [copy[i], copy[j]] = [copy[j], copy[i]];
      return copy;
    });
  }, []);

  const remove = useCallback((id: string) => setDraft((rows) => rows?.filter((c) => c.uid !== id) ?? rows), []);

  const add = useCallback(() => {
    const id = uid();
    setDraft((rows) => [...(rows ?? []), { uid: id, key: null, title: "", content: "", is_active: true }]);
    return id;
  }, []);

  /** Standard clauses not in the wording (removed, or added to the standard wording since it was customised). */
  const missing = useMemo(() => {
    const have = new Set((draft ?? []).map((c) => c.key));
    return (query.data?.defaults ?? []).filter((d) => d.key && !have.has(d.key));
  }, [draft, query.data]);

  /** Put a standard clause back, next to where it sits in the standard wording. */
  const addStandard = useCallback(
    (key: string) => {
      const order = (query.data?.defaults ?? []).map((d) => d.key);
      const d = defaults.get(key);
      if (!d) return;
      const at = order.indexOf(key);
      setDraft((rows) => {
        if (!rows) return rows;
        let after = -1;
        rows.forEach((c, i) => {
          const pos = c.key ? order.indexOf(c.key) : -1;
          if (pos !== -1 && pos < at) after = i;
        });
        const copy = [...rows];
        copy.splice(after + 1, 0, {
          uid: uid(),
          key,
          title: d.title,
          content: d.content,
          is_active: true,
          applies_to: d.applies_to,
        });
        return copy;
      });
    },
    [defaults, query.data]
  );

  const restore = useCallback(
    (id: string, key: string) => {
      const d = defaults.get(key);
      if (d) patch(id, { title: d.title, content: d.content });
    },
    [defaults, patch]
  );

  const settle = (t: ContractTemplate) => {
    qc.setQueryData(agencyPartnerKeys.contractTemplate(scope), t);
    setDraft(toDraft(t));
  };

  const save = async () => {
    if (!draft) return;
    const t = await action.submit(() => agencyPartnersApi.saveContractTemplate(strip(draft)));
    if (t) settle(t);
  };

  const resetAll = async () => {
    const t = await action.submit(() => agencyPartnersApi.resetContractTemplate());
    if (t) settle(t);
  };

  return {
    draft,
    customised: query.data?.customised ?? false,
    isDefaultWording: (c: DraftClause) => {
      const d = c.key ? defaults.get(c.key) : undefined;
      return Boolean(d && d.title === c.title.trim() && d.content === c.content.trim());
    },
    loading: query.isPending,
    failed: query.isError,
    retry: () => void query.refetch(),
    dirty,
    canSave: dirty && !invalid && !noneOn,
    noneOn,
    patch,
    move,
    remove,
    add,
    restore,
    missing,
    addStandard,
    discard: () => query.data && setDraft(toDraft(query.data)),
    save,
    resetAll,
    saving: action.submitting,
    error: action.error,
  };
}
