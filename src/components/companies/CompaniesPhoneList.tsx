// src/components/companies/CompaniesPhoneList.tsx
// The Corporate tab on phones: pinned search and filter, then one row per company. A tap opens it.
"use client";

import Link from "next/link";
import { Buildings, CaretRight, Funnel, Plus, User, UsersThree } from "@phosphor-icons/react/ssr";
import CompaniesEmpty from "@/components/companies/CompaniesEmpty";
import { FloatingButton, FloatingDock } from "@/components/ui/FloatingDock";
import MobilePageToolbar from "@/components/ui/MobilePageToolbar";
import StatusBadge from "@/components/ui/StatusBadge";
import type { CompaniesList } from "@/hooks/companies/useCompaniesList";
import { companyStatusInfo } from "@/lib/companies/status";
import { AVATAR_TONE } from "@/lib/status";

interface Props {
  list: CompaniesList;
  onAddCompany: () => void;
  onShowIndividuals: () => void;
}

export default function CompaniesPhoneList({ list, onAddCompany, onShowIndividuals }: Props) {
  return (
    <div className="relative animate-in fade-in animate-duration-300 md:hidden">
      <MobilePageToolbar
        sticky
        search={list.search}
        onSearchChange={list.setSearch}
        searchPlaceholder="Search companies..."
        filters={[
          {
            id: "company-status",
            label: "Status",
            options: list.filterOptions,
            value: list.filter,
            onChange: list.setFilter,
            icon: Funnel,
          },
        ]}
      />

      <div className="pb-4">
        {list.loading || !list.shown.length ? (
          <CompaniesEmpty list={list} onAddCompany={onAddCompany} />
        ) : (
          <ul className="divide-y divide-surface-border overflow-hidden rounded-ui bg-surface">
            {list.shown.map((c) => {
              const status = companyStatusInfo(c);
              return (
                <li key={c.id}>
                  <Link
                    href={`/dashboard/clients/companies/${c.id}`}
                    className="flex items-center gap-3 p-3 transition-colors active:bg-surface-hover"
                  >
                    <span
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-ui border ${AVATAR_TONE[status.tone]}`}
                    >
                      <Buildings size={22} aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold tracking-tight text-ink-primary">{c.name}</span>
                      <span className="mt-0.5 block truncate text-xs text-ink-muted">
                        {[c.type_label, c.admin?.full_name].filter(Boolean).join(" · ") || "No details yet"}
                      </span>
                      <span className="mt-1 flex items-center gap-3">
                        <StatusBadge look="label" size="sm" {...status} />
                        <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
                          <UsersThree size={14} aria-hidden="true" />
                          {c.staff_count} staff
                        </span>
                      </span>
                    </span>
                    <CaretRight size={16} aria-hidden="true" className="shrink-0 text-ink-subtle" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <FloatingDock hiddenFrom="lg">
        <FloatingButton variant="secondary" icon={User} label="Switch to Individual" onClick={onShowIndividuals} />
        <FloatingButton icon={Plus} label="Add Company" onClick={onAddCompany} />
      </FloatingDock>
    </div>
  );
}
