// src/hooks/partner/portal/useSuggestionDraft.ts
// The partner's suggestions while they write them: one per section at most, plus new sections.
// Nothing is sent until they press Send.
"use client";

import { useState } from "react";
import type { SlotMode } from "@/components/partner-contract/ClauseSuggestSlot";
import type { ClauseChangeValues } from "@/components/partner-contract/ClauseChangeForm";
import type { RefClause } from "@/lib/partner-contract/changes";
import type { ClauseChangeAction, ClauseChangeInput } from "@/lib/partner-contract/types";

export interface DraftChange {
  key: string;
  action: ClauseChangeAction;
  clause_ref: string | null;
  old_title: string | null;
  old_content: string | null;
  title: string | null;
  content: string | null;
  reason: string;
}

export function useSuggestionDraft() {
  const [drafts, setDrafts] = useState<DraftChange[]>([]);
  const [editing, setEditing] = useState<{ ref: string; mode: SlotMode } | null>(null);
  const [adding, setAdding] = useState(false);
  const [counter, setCounter] = useState(1);

  const saveSection = (clause: RefClause, mode: SlotMode, values: ClauseChangeValues) => {
    const draft: DraftChange = {
      key: clause.ref,
      action: mode,
      clause_ref: clause.ref,
      old_title: clause.title,
      old_content: clause.content,
      title: mode === "remove" ? null : values.title,
      content: mode === "remove" ? null : values.content,
      reason: values.reason,
    };
    setDrafts((list) => [...list.filter((d) => d.key !== clause.ref), draft]);
    setEditing(null);
  };

  const saveNew = (values: ClauseChangeValues) => {
    setDrafts((list) => [
      ...list,
      { key: `new-${counter}`, action: "add", clause_ref: null, old_title: null, old_content: null, ...values },
    ]);
    setCounter((n) => n + 1);
    setAdding(false);
  };

  const inputs = (): ClauseChangeInput[] =>
    drafts.map((d) => ({
      action: d.action,
      clause_ref: d.clause_ref,
      title: d.title ?? undefined,
      content: d.content ?? undefined,
      reason: d.reason || undefined,
    }));

  const reset = () => {
    setDrafts([]);
    setEditing(null);
    setAdding(false);
  };

  return {
    drafts,
    draftFor: (ref: string) => drafts.find((d) => d.key === ref) ?? null,
    editing,
    open: (ref: string, mode: SlotMode) => {
      setAdding(false);
      setEditing({ ref, mode });
    },
    close: () => setEditing(null),
    adding,
    setAdding: (on: boolean) => {
      setEditing(null);
      setAdding(on);
    },
    saveSection,
    saveNew,
    remove: (key: string) => setDrafts((list) => list.filter((d) => d.key !== key)),
    inputs,
    reset,
  };
}
