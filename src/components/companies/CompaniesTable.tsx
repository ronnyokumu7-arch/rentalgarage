// src/components/companies/CompaniesTable.tsx
// The Corporate tab on tablets and desktop.
"use client";

import { useRouter } from "next/navigation";
import { ArrowSquareOut, Buildings, Phone, PhoneCall } from "@phosphor-icons/react/ssr";
import AddClientButton from "@/components/client/AddClientButton";
import CompaniesEmpty from "@/components/companies/CompaniesEmpty";
import DataTable, { type ColumnMeta, type RowAction } from "@/components/ui/DataTable";
import ListToolbar, { type ToolbarMetric } from "@/components/ui/ListToolbar";
import StatusBadge from "@/components/ui/StatusBadge";
import TableLink from "@/components/ui/TableLink";
import { COL, HIDE_BELOW } from "@/components/ui/tableColumns";
import type { CompaniesList } from "@/hooks/companies/useCompaniesList";
import type { CompanyListItem } from "@/lib/api/companies";
import { companyStatusInfo } from "@/lib/companies/status";
import { formatDay } from "@/lib/format-date";
import { displayPhone } from "@/lib/phone";
import { AVATAR_TONE } from "@/lib/status";

const href = (c: CompanyListItem) => `/dashboard/clients/companies/${c.id}`;
const muted = (text: string) => <span className="text-sm text-ink-subtle">{text}</span>;
/** The number to ring: the company admin's, or the company's own. */
const phoneOf = (c: CompanyListItem) => c.admin?.phone ?? c.phone;

interface Props {
  list: CompaniesList;
  onAddClient: () => void;
  onAddCompany: () => void;
}

export default function CompaniesTable({ list, onAddClient, onAddCompany }: Props) {
  const router = useRouter();
  // Counts are of companies in use, so they're hidden while the archive shows.
  const metrics: ToolbarMetric[] = list.archived
    ? []
    : [
        { label: "Approved", value: list.counts.approved, tone: "success", filter: "approved" },
        ...(list.counts.suspended > 0 || list.filter === "suspended"
          ? [{ label: "Suspended", value: list.counts.suspended, tone: "danger" as const, filter: "suspended" }]
          : []),
      ];

  const rowActions = (c: CompanyListItem): RowAction<CompanyListItem>[] => {
    const phone = phoneOf(c);
    return [
      { label: "Open company", icon: ArrowSquareOut, onClick: () => router.push(href(c)) },
      {
        label: c.admin ? `Call ${c.admin.full_name}` : "Call company",
        icon: PhoneCall,
        disabled: !phone,
        onClick: () => {
          if (phone) window.location.href = `tel:${phone}`;
        },
      },
    ];
  };

  return (
    <div className="hidden rounded-ui border border-surface-border bg-surface shadow-[var(--shadow-card)] animate-in fade-in animate-duration-300 md:block">
      <ListToolbar
        metrics={metrics}
        attention={{ label: "Pending", value: list.counts.pending, filter: "pending", tone: "warning" }}
        search={list.search}
        onSearchChange={list.setSearch}
        searchPlaceholder="Search companies..."
        filterId="company-status"
        filterLabel="Status"
        filterValue={list.filter}
        onFilterChange={list.setFilter}
        filterOptions={list.filterOptions}
        action={<AddClientButton onClick={onAddClient} onAddCompany={onAddCompany} />}
      />
      {list.loading || !list.shown.length ? (
        <CompaniesEmpty list={list} onAddCompany={onAddCompany} />
      ) : (
        <div className="overflow-hidden rounded-b-ui">
          <DataTable
            data={list.paged}
            getRowId={(c: CompanyListItem) => c.id}
            rowActions={rowActions}
            currentPage={list.currentPage}
            totalPages={list.totalPages}
            totalItems={list.shown.length}
            pageSize={list.pageSize}
            onPageChange={list.setPage}
            viewMode="desktop"
            columns={[
              {
                header: "Company",
                accessorKey: "name",
                meta: COL.identityFlex,
                cell: ({ row }) => (
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-ui border ${AVATAR_TONE[companyStatusInfo(row.original).tone]}`}
                    >
                      <Buildings size={16} aria-hidden="true" />
                    </div>
                    <TableLink href={href(row.original)}>{row.original.name}</TableLink>
                  </div>
                ),
              },
              {
                header: "Type",
                accessorKey: "type_label",
                meta: COL.label,
                cell: ({ row }) =>
                  row.original.type_label ? (
                    <span className="text-sm text-ink-secondary">{row.original.type_label}</span>
                  ) : (
                    muted("Not added")
                  ),
              },
              {
                header: "Contact",
                id: "contact",
                accessorFn: (c: CompanyListItem) => c.admin?.full_name ?? "",
                meta: { width: 170 } as ColumnMeta,
                cell: ({ row }) =>
                  row.original.admin ? (
                    <span className="text-sm text-ink-secondary">{row.original.admin.full_name}</span>
                  ) : (
                    muted("Not added")
                  ),
              },
              {
                header: "Phone",
                id: "phone",
                accessorFn: (c: CompanyListItem) => phoneOf(c) ?? "",
                meta: COL.phone,
                cell: ({ row }) => {
                  const phone = phoneOf(row.original);
                  return phone ? (
                    <TableLink
                      variant="contact"
                      href={`tel:${phone}`}
                      leading={<Phone size={12} className="shrink-0 text-ink-subtle" aria-hidden="true" />}
                    >
                      {displayPhone(phone)}
                    </TableLink>
                  ) : (
                    muted("No phone")
                  );
                },
              },
              {
                header: "Staff",
                accessorKey: "staff_count",
                meta: COL.count,
                cell: ({ row }) => <span className="text-sm text-ink-secondary">{row.original.staff_count}</span>,
              },
              {
                header: "Status",
                accessorKey: "status",
                meta: { width: 180 } as ColumnMeta,
                cell: ({ row }) => <StatusBadge look="label" {...companyStatusInfo(row.original)} />,
              },
              {
                header: "Date Added",
                accessorKey: "created_at",
                meta: { ...COL.date, hideBelow: HIDE_BELOW.laptop } as ColumnMeta,
                cell: ({ row }) => (
                  <span className="whitespace-nowrap text-sm text-ink-muted">{formatDay(row.original.created_at)}</span>
                ),
              },
            ]}
          />
        </div>
      )}
    </div>
  );
}
