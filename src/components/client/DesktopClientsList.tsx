// src/components/client/DesktopClientsList.tsx
"use client";

import { useRouter } from "next/navigation";
import {
  Users,
  Envelope as Mail,
  Phone,
  User,
  Archive,
  Funnel as Filter,
  Shield,
  ShieldWarning as ShieldAlert,
  CircleNotch as Loader2,
  ArrowRight,
  Clock,
  ChatCircle as MessageCircle,
  PhoneCall,
} from "@phosphor-icons/react/ssr";
import DataTable, { RowAction } from "@/components/ui/DataTable";
import ListToolbar, { ToolbarMetric } from "@/components/ui/ListToolbar";
import AddClientButton from "@/components/client/AddClientButton";
import ReviewVerificationModal from "@/components/client/ReviewVerificationModal";
import VerifiedClientBadge from "@/components/client/VerifiedClientBadge";
import ClientStatusPill from "@/components/client/ClientStatusPill";
import DrivingArrangementPill from "@/components/client/DrivingArrangementPill";
import { getClientDisplayName } from "@/lib/client-name";
import { useState } from "react";

/* ──────────────────────────────────────────────────────────────────────
   Shared config
────────────────────────────────────────────────────────────────────── */

const getWhatsAppNumber = (rawPhone?: string | null): string | null => {
  if (!rawPhone) return null;
  const digits = rawPhone.replace(/\D/g, "");
  if (!digits) return null;
  if (digits.startsWith("254")) return digits;
  if (digits.startsWith("0")) return `254${digits.slice(1)}`;
  if (digits.startsWith("7") || digits.startsWith("1")) return `254${digits}`;
  return digits;
};

/* ──────────────────────────────────────────────────────────────────────
   Props
────────────────────────────────────────────────────────────────────── */

interface DesktopClientsListProps {
  loading: boolean;
  search: string;
  setSearch: (v: string) => void;
  statusFilter: string | null;
  setStatusFilter: (v: string | null) => void;
  statusOptions: { label: string; value: string; count: number }[];
  filteredClients: any[];
  paginatedClients: any[];
  pendingClients: number;
  clientMetrics: { total: number; active: number; inactive: number };
  currentPage: number;
  setCurrentPage: (p: number) => void;
  totalPages: number;
  pageSize: number;
  handleVerify: (id: number) => void;
  handleReactivate: (id: number) => void;
  handleArchive: (id: number) => void;
  refetch: () => void;
  onAddClient: () => void;
}

export default function DesktopClientsList({
  loading,
  search,
  setSearch,
  statusFilter,
  setStatusFilter,
  statusOptions,
  filteredClients,
  paginatedClients,
  pendingClients,
  clientMetrics,
  currentPage,
  setCurrentPage,
  totalPages,
  pageSize,
  handleVerify,
  handleReactivate,
  handleArchive,
  refetch,
  onAddClient,
}: DesktopClientsListProps) {
  const router = useRouter();
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [reviewClientId, setReviewClientId] = useState<number | null>(null);

  const metrics: ToolbarMetric[] = [
    { label: "Clients", value: clientMetrics.total },
    { label: "Active", value: clientMetrics.active, className: "text-[var(--color-success-text)]" },
    { label: "Inactive", value: clientMetrics.inactive, className: "text-[var(--color-danger-text)]" },
  ];

  const getClientActions = (client: any): RowAction<any>[] =>
    [
      {
        label: "View Full Profile",
        icon: User,
        onClick: () => router.push(`/dashboard/clients/${client.id}`),
      },
      {
        label: "Call Client",
        icon: PhoneCall,
        onClick: () => {
          const phone = client.phone || "";
          if (phone) window.location.href = `tel:${phone.replace(/\s/g, "")}`;
        },
        disabled: !client.phone,
      },
      {
        label: "WhatsApp Chat",
        icon: MessageCircle,
        onClick: () => {
          const wa = getWhatsAppNumber(client.phone);
          if (wa) window.open(`https://wa.me/${wa}`, "_blank", "noopener,noreferrer");
        },
        disabled: !getWhatsAppNumber(client.phone),
      },
      {
        label:
          client.verification_status === "under_review"
            ? "Review Verification"
            : client.verification_status === "rejected" || client.status === "pending"
              ? "Start Verification"
              : "Suspend Client",
        icon: client.verification_status === "under_review" ? Clock : Shield,
        variant:
          client.verification_status === "under_review" ||
          client.verification_status === "rejected" ||
          client.status === "pending"
            ? "primary"
            : "default",
        separator: true,
        onClick: () => {
          if (client.verification_status === "under_review") {
            setReviewClientId(client.id);
            setReviewModalOpen(true);
          } else {
            handleVerify(client.id);
          }
        },
        disabled:
          client.status !== "pending" &&
          client.status !== "active" &&
          client.verification_status !== "rejected" &&
          client.verification_status !== "under_review",
      },
      {
        label: client.status === "suspended" ? "Reactivate Client" : undefined,
        icon: Shield,
        variant: "primary",
        onClick: () => handleReactivate(client.id),
        disabled: client.status !== "suspended",
      },
      {
        label: "Archive Client",
        icon: Archive,
        variant: "danger",
        separator: true,
        onClick: () => handleArchive(client.id),
      },
    ].filter((action) => !!action.label) as RowAction<any>[];

  return (
    <>
      <div className="hidden md:block bg-[var(--color-surface)] rounded-2xl border border-[var(--color-surface-border)] shadow-[var(--shadow-card)] overflow-hidden animate-in fade-in duration-300">
        
        {/* ✅ Shared ListToolbar replaces the inline toolbar */}
        <ListToolbar
          metrics={metrics}
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search clients..."
          filterId="client-status"
          filterLabel="Status"
          filterValue={statusFilter}
          onFilterChange={setStatusFilter}
          filterOptions={statusOptions}
          action={<AddClientButton onClick={onAddClient} />}
        />

        {/* Pending banner */}
        {!loading && pendingClients > 0 && statusFilter !== "pending" && (
          <button
            type="button"
            onClick={() => setStatusFilter("pending")}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-amber-500/10 border-b border-amber-500/20 text-amber-700 dark:text-amber-400 hover:bg-amber-500/15 transition-colors text-sm font-semibold"
          >
            <ShieldAlert size={16} aria-hidden="true" />
            {pendingClients} {pendingClients === 1 ? "client" : "clients"} awaiting your review
            <ArrowRight size={14} className="opacity-70" aria-hidden="true" />
          </button>
        )}

        {!loading && statusFilter === "pending" && (
          <div className="w-full flex items-center justify-between px-4 py-3 bg-blue-500/10 border-b border-blue-500/20 text-blue-700 dark:text-blue-400 text-sm font-semibold">
            <span className="flex items-center gap-2">
              <Filter size={14} aria-hidden="true" />
              Viewing {filteredClients.length} pending {filteredClients.length === 1 ? "client" : "clients"}
            </span>
            <button
              type="button"
              onClick={() => setStatusFilter(null)}
              className="text-xs font-bold px-2 py-1 rounded-md bg-blue-500/20 hover:bg-blue-500/30 transition-colors"
            >
              Clear Filter
            </button>
          </div>
        )}

        {loading ? (
          <div className="p-12 text-center text-[var(--color-ink-muted)] flex items-center justify-center gap-2">
            <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" /> Loading clients...
          </div>
        ) : filteredClients.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-16 h-16 rounded-2xl bg-[var(--color-surface-hover)] border border-[var(--color-surface-border)] flex items-center justify-center mx-auto mb-4">
              <Users size={24} className="text-[var(--color-ink-subtle)]" aria-hidden="true" />
            </div>
            <h3 className="text-base font-bold text-[var(--color-ink)] mb-2">No clients found</h3>
            <p className="text-sm text-[var(--color-ink-muted)] mb-4">
              Try adjusting your search query or filters.
            </p>
          </div>
        ) : (
          <DataTable
            data={paginatedClients}
            columns={[
              {
                header: "Client",
                accessorKey: "full_name",
                cell: ({ row }) => {
                  const client = row.original as any;
                  return (
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-[var(--color-surface-hover)] border border-[var(--color-surface-border)] flex items-center justify-center text-[var(--color-ink-subtle)] shrink-0">
                        <User size={16} weight="regular" aria-hidden="true" />
                      </div>
                      <div className="min-w-0 flex flex-col">
                        <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              router.push(`/dashboard/clients/${client.id}`);
                            }}
                            className="text-sm font-semibold text-[var(--color-ink)] truncate hover:text-[var(--color-primary)] transition-colors text-left"
                          >
                            {getClientDisplayName(client.full_name)}
                          </button>
                          {client.verification_status === "verified" && (
                            <VerifiedClientBadge />
                          )}
                        </div>
                        {client.email ? (
                          <a
                            href={`mailto:${client.email}`}
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center gap-1.5 text-xs text-[var(--color-ink-muted)] hover:text-[var(--color-primary)] transition-colors truncate mt-0.5"
                          >
                            <Mail size={12} className="text-[var(--color-ink-subtle)] flex-shrink-0" aria-hidden="true" />
                            <span className="truncate">{client.email}</span>
                          </a>
                        ) : (
                          <p className="text-xs text-[var(--color-ink-muted)] truncate mt-0.5">No email</p>
                        )}
                      </div>
                    </div>
                  );
                },
              },
              {
                header: "Contact",
                accessorKey: "phone",
                cell: ({ row }) => (
                  <div className="flex items-center gap-2 text-sm text-[var(--color-ink)]">
                    <Phone size={12} className="text-[var(--color-ink-subtle)] flex-shrink-0" aria-hidden="true" />
                    <span className="font-medium">{row.original.phone}</span>
                  </div>
                ),
              },
              {
                header: "National ID",
                accessorKey: "id_number",
                cell: ({ row }) =>
                  row.original.id_number ? (
                    <span className="text-sm font-semibold text-[var(--color-ink)] tracking-wide font-mono">
                      {row.original.id_number}
                    </span>
                  ) : (
                    <span className="text-sm text-[var(--color-ink-subtle)] italic">Not provided</span>
                  ),
              },
              {
                header: "Arrangement",
                accessorKey: "driving_arrangement",
                cell: ({ row }) => {
                  const client = row.original as any;
                  return <DrivingArrangementPill arrangement={client.driving_arrangement || "self_drive"} />;
                },
              },
              {
                header: "Driving License",
                accessorKey: "dl_number",
                cell: ({ row }) =>
                  row.original.dl_number ? (
                    <span className="text-sm font-semibold text-[var(--color-ink)] tracking-wide font-mono">
                      {row.original.dl_number}
                    </span>
                  ) : (
                    <span className="text-sm text-[var(--color-ink-subtle)] italic">Not provided</span>
                  ),
              },
              {
                header: "Status",
                accessorKey: "status",
                cell: ({ row }) => {
                  const client = row.original as any;
                  return <ClientStatusPill status={client.status} />;
                },
              },
            ]}
            rowActions={getClientActions}
            getRowId={(client: any) => client.id}
            onRowClick={(client: any) => router.push(`/dashboard/clients/${client.id}`)}
            loading={loading}
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={filteredClients.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            viewMode="desktop"
          />
        )}
      </div>

      <ReviewVerificationModal
        isOpen={reviewModalOpen}
        onClose={() => {
          setReviewModalOpen(false);
          setReviewClientId(null);
        }}
        personId={reviewClientId || 0}
        personType="client"
        onSuccess={() => refetch()}
      />
    </>
  );
}
