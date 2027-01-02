// src/components/companies/DrivesFor.tsx
// On a client's page: the company they drive for, if any. Shows nothing otherwise.
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Buildings, CaretRight } from "@phosphor-icons/react";
import StatusBadge from "@/components/ui/StatusBadge";
import { useLiveRefresh } from "@/hooks/useLiveRefresh";
import { companiesApi, type ClientCompany } from "@/lib/api/companies";
import { COMPANY_STATUS } from "@/lib/companies/status";

export default function DrivesFor({ clientId }: { clientId: number }) {
  const [company, setCompany] = useState<ClientCompany | null>(null);
  const load = useCallback(() => {
    companiesApi
      .ofClient(clientId)
      .then(setCompany)
      .catch(() => {});
  }, [clientId]);
  useEffect(load, [load]);
  useLiveRefresh(load, true, ["companies"]);

  if (!company) return null;
  return (
    <Link
      href={`/dashboard/clients/companies/${company.company_id}`}
      className="group flex items-center gap-3 rounded-ui border border-surface-border bg-surface p-4 shadow-card transition-colors hover:border-primary/40"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-ui bg-primary-subtle text-primary">
        <Buildings size={20} weight="duotone" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-ink-primary group-hover:text-primary">
          Drives for {company.name}
        </span>
        {company.work_email && <span className="block truncate text-xs text-ink-muted">{company.work_email}</span>}
      </span>
      <StatusBadge look="label" size="sm" {...COMPANY_STATUS[company.status]} />
      <CaretRight size={16} aria-hidden="true" className="shrink-0 text-ink-subtle" />
    </Link>
  );
}
