// src/hooks/agency-partners/usePartnerAction.ts
// Runs one agency action on a partner, then refreshes what it changed.
// Deliberately not a react-query mutation: those retry on network errors, and
// a payout or deduction must never be sent twice by the client on its own.
"use client";

import { useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useFormSubmission } from "@/hooks/useFormSubmission";
import { agencyPartnerKeys, useAgencyPartnerScope } from "@/hooks/agency-partners/agencyPartnerKeys";

export function usePartnerAction(partnerId?: number) {
  const queryClient = useQueryClient();
  const { scope } = useAgencyPartnerScope();
  const form = useFormSubmission();
  const { run } = form;

  /** Resolves to the action's result, or null if it failed (the error is on `error`). */
  const submit = useCallback(
    async <T,>(action: () => Promise<T>): Promise<T | null> => {
      let result: T | null = null;
      const ok = await run(async () => {
        result = await action();
      });
      if (!ok) return null;
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: agencyPartnerKeys.list(scope) }),
        partnerId
          ? queryClient.invalidateQueries({ queryKey: agencyPartnerKeys.partner(scope, partnerId) })
          : Promise.resolve(),
        queryClient.invalidateQueries({ queryKey: agencyPartnerKeys.assignable(scope) }),
      ]);
      return result;
    },
    [run, queryClient, scope, partnerId],
  );

  return {
    submit,
    submitting: form.submitting,
    error: form.error,
    fieldErrors: form.fieldErrors,
    clearErrors: form.clearErrors,
    setError: form.setError,
  };
}
