// src/components/agency-partners/list/PartnersTable.tsx
// Desktop list: toolbar (counts, search, status filter, invite) + table.
"use client";

import { useRouter } from "next/navigation";
import { Funnel, Handshake } from "@phosphor-icons/react";
import DataTable from "@/components/ui/DataTable";
import EmptyState from "@/components/ui/EmptyState";
import ListToolbar, { type ToolbarMetric } from "@/components/ui/ListToolbar";
import InviteButton from "@/components/agency-partners/list/InviteButton";
import { partnerColumns } from "@/components/agency-partners/list/partnerColumns";
import { PARTNERS_PAGE_SIZE, type usePartnerListView } from "@/hooks/agency-partners/usePartnerListView";
import { partnerPath } from "@/lib/agency-partners/format";

interface PartnersTableProps {
  view: ReturnType<typeof usePartnerListView>;
  loading: boolean;
  onInvite: () => void;
}

export default function PartnersTable({ view, loading, onInvite }: PartnersTableProps) {
  const router = useRouter();
  const metrics: ToolbarMetric[] = [
    { label: "Active", value: view.counts.byStatus.active, tone: "success", filter: "active" },
    { label: "Cars", value: view.counts.cars, tone: "info" },
  ];

  return (
    <div className="hidden md:block bg-surface rounded-ui border border-surface-border shadow-card overflow-hidden">
      <ListToolbar
        metrics={metrics}
        attention={{
          label: "Invited",
          value: view.counts.byStatus.invited,
          filter: "invited",
          tone: "warning",
        }}
        search={view.search}
        onSearchChange={view.setSearch}
        searchPlaceholder="Search partners…"
        filterId="partner-account-status"
        filterLabel="Account"
        filterValue={view.status}
        onFilterChange={view.setStatus}
        filterOptions={view.statusOptions}
        filterIcon={Funnel}
        action={<InviteButton onClick={onInvite} />}
      />
      {!loading && view.totalItems === 0 ? (
        view.filtering ? (
          <EmptyState icon={Handshake} title="No partners match" description="Try a different search or filter." />
        ) : (
          <EmptyState
            icon={Handshake}
            title="No partners yet"
            description="Invite car owners whose cars you rent out. They'll see their earnings and payouts in the partner portal."
            action={<InviteButton onClick={onInvite} />}
          />
        )
      ) : (
        <DataTable
          data={view.pageItems}
          columns={partnerColumns}
          loading={loading}
          getRowId={(p) => p.id}
          onRowClick={(p) => router.push(partnerPath(p.id))}
          rowActionsTrigger="none"
          currentPage={view.currentPage}
          totalPages={view.totalPages}
          totalItems={view.totalItems}
          pageSize={PARTNERS_PAGE_SIZE}
          onPageChange={view.setPage}
        />
      )}
    </div>
  );
}
