// src/hooks/companies/useCompanyActions.ts
// Decisions on a company: approve, reject, suspend, reactivate, allow a free
// email, archive, restore. Rejecting, suspending and allowing ask for a reason.
"use client";

import { useState } from "react";
import { companiesApi, type Company } from "@/lib/api/companies";
import { getApiErrorMessage } from "@/lib/api-error";
import toast from "@/lib/notifications";
import { confirmAction } from "@/lib/utils/confirmAction";

export type ReasonFor = "reject" | "suspend" | "allowFreeEmail";

export function useCompanyActions(company: Company | null, onChange: (c: Company) => void) {
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState<ReasonFor | null>(null);

  const run = async (question: string, confirmLabel: string, call: (id: number) => Promise<Company>, done: string) => {
    if (!company || busy || !(await confirmAction(question, { confirmLabel }))) return;
    setBusy(true);
    try {
      onChange(await call(company.id));
      toast.success(done);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "That didn't work. Check your connection and try again."));
    } finally {
      setBusy(false);
    }
  };

  const name = company?.name ?? "";
  return {
    busy,
    asking,
    ask: setAsking,
    closeReason: () => setAsking(null),
    approve: () =>
      run(
        `Approve ${name}? You have checked their details and documents.`,
        "Approve",
        companiesApi.approve,
        `${name} approved`
      ),
    reactivate: () => run(`Reactivate ${name}?`, "Reactivate", companiesApi.reactivate, `${name} reactivated`),
    archive: () =>
      run(
        `Archive ${name}? You can restore it later from the Archived filter.`,
        "Archive",
        companiesApi.archive,
        `${name} archived`
      ),
    restore: () => run(`Restore ${name}?`, "Restore", companiesApi.restore, `${name} restored`),
  };
}

export type CompanyActions = ReturnType<typeof useCompanyActions>;
