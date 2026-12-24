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
  UserPlus,
  Copy,
  CheckCircle,
} from "@phosphor-icons/react/ssr";
import DataTable, { RowAction, ColumnMeta } from "@/components/ui/DataTable";
import ListToolbar, { ToolbarMetric } from "@/components/ui/ListToolbar";
import AddClientButton from "@/components/client/AddClientButton";
import ReviewVerificationModal from "@/components/client/ReviewVerificationModal";
import StatusBadge from "@/components/ui/StatusBadge";
import { clientAvatarStatus, type ClientBookingState } from "@/lib/clients/avatar";
import { clientStatusInfo } from "@/lib/clients/shownStatus";
import DrivingArrangementPill from "@/components/client/DrivingArrangementPill";
import { COL, HIDE_BELOW } from "@/components/ui/tableColumns";
import { displayPhone } from "@/lib/phone";
import Modal from "@/components/ui/Modal";
import { clientsApi } from "@/lib/api/clients";
import { getClientDisplayName } from "@/lib/client-name";
import { useState } from "react";
import TableLink from "@/components/ui/TableLink";
import { copyText } from "@/lib/utils/clipboard";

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

/** Date — 13 Mar 2026 (en-GB day-first) */
const formatDate = (s?: string | null) => {
  if (!s) return "—";
  const d = new Date(s);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

/** Mask an ID — keep the last 3 characters, prefix with ***. */
const maskId = (id?: string | null): string | null => {
  if (!id) return null;
  const s = String(id).trim();
  if (!s) return null;
  if (s.length <= 4) return s;
  return `***${s.slice(-3)}`;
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
  handleSuspend: (id: number) => void;
  handleReactivate: (id: number) => void;
  handleArchive: (id: number) => void;
  refetch: () => void;
  onAddClient: () => void;
  /** Who is booked or out on a trip, for the avatar colour. */
  clientBookingStateMap?: Map<number, ClientBookingState>;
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
  handleSuspend,
  handleReactivate,
  handleArchive,
  refetch,
  onAddClient,
  clientBookingStateMap,
}: DesktopClientsListProps) {
  const router = useRouter();
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [reviewClientId, setReviewClientId] = useState<number | null>(null);

  // ✅ Portal Invite State
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [inviteLink, setInviteLink] = useState("");
  const [isInviting, setIsInviting] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);

  const metrics: ToolbarMetric[] = [
    { label: "Clients", value: clientMetrics.total },
    { label: "Active", value: clientMetrics.active, className: "text-[var(--color-success-text)]" },
    { label: "Inactive", value: clientMetrics.inactive, className: "text-[var(--color-danger-text)]" },
  ];

  // ✅ Portal Invite Handler
  const handleInvitePortal = async (clientId: number) => {
    setIsInviting(true);
    setCopySuccess(false);
    try {
      const res = await clientsApi.inviteToPortal({ client_id: clientId, channel: "email" });
      setInviteLink(res.setup_url);
      setInviteModalOpen(true);
    } catch (err) {
      console.error("Failed to generate portal invite:", err);
    } finally {
      setIsInviting(false);
    }
  };

  const handleCopyLink = () => {
    if (inviteLink) {
      copyText(inviteLink);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    }
  };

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
        label: "Send Email",
        icon: Mail,
        onClick: () => {
          if (client.email) window.location.href = `mailto:${client.email}`;
        },
        disabled: !client.email,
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
      // ✅ NEW: Invite to Portal Action
      {
        label: client.is_portal_user ? "Portal Activated" : "Invite to Portal",
        icon: client.is_portal_user ? CheckCircle : UserPlus,
        variant: client.is_portal_user ? "default" : "primary",
        onClick: () => !client.is_portal_user && handleInvitePortal(client.id),
        disabled: client.is_portal_user,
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
          } else if (client.verification_status === "rejected" || client.status === "pending") {
            handleVerify(client.id);
          } else {
            handleSuspend(client.id);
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
      <div className="hidden md:block bg-[var(--color-surface)] rounded-ui border border-[var(--color-surface-border)] shadow-[var(--shadow-card)] animate-in fade-in animate-duration-300">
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
              className="text-xs font-bold px-2 py-1 rounded-ui bg-blue-500/20 hover:bg-blue-500/30 transition-colors"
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
            <div className="w-16 h-16 rounded-ui bg-[var(--color-surface-hover)] border border-[var(--color-surface-border)] flex items-center justify-center mx-auto mb-4">
              <Users size={24} className="text-[var(--color-ink-subtle)]" aria-hidden="true" />
            </div>
            <h3 className="text-base font-bold text-[var(--color-ink)] mb-2">No clients found</h3>
            <p className="text-sm text-[var(--color-ink-muted)] mb-4">Try adjusting your search query or filters.</p>
          </div>
        ) : (
          <div className="rounded-b-ui overflow-hidden">
            <DataTable
              data={paginatedClients}
              columns={[
                /* 1. Client — stretches: avatar and name */
                {
                  header: "Client",
                  accessorKey: "full_name",
                  meta: COL.identityFlex,
                  cell: ({ row }) => {
                    const client = row.original as any;
                    const avatar = clientAvatarStatus(client, clientBookingStateMap?.get(client.id));
                    return (
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-full border flex items-center justify-center shrink-0 transition-colors ${avatar.className}`}
                          title={avatar.label}
                        >
                          <User size={16} weight="regular" aria-hidden="true" />
                        </div>
                        <div className="min-w-0 flex flex-col">
                          <TableLink href={`/dashboard/clients/${client.id}`}>
                            {getClientDisplayName(client.full_name)}
                          </TableLink>
                        </div>
                      </div>
                    );
                  },
                },
                /* 2. Phone (email lives on the client's page) */
                {
                  header: "Phone",
                  accessorKey: "phone",
                  meta: COL.phone,
                  cell: ({ row }) => {
                    const client = row.original as any;
                    return client.phone ? (
                      <TableLink
                        variant="contact"
                        href={`tel:${String(client.phone).replace(/\s/g, "")}`}
                        leading={<Phone size={12} className="flex-shrink-0 text-ink-subtle" aria-hidden="true" />}
                      >
                        {displayPhone(client.phone)}
                      </TableLink>
                    ) : (
                      <span className="text-sm text-ink-subtle">No phone</span>
                    );
                  },
                },
                /* 3. National ID — its own column, masked (as on Drivers) */
                {
                  header: "National ID",
                  accessorKey: "id_number",
                  meta: { width: 140 } as ColumnMeta,
                  cell: ({ row }) => {
                    const client = row.original as any;
                    const masked = client.id_number_masked ?? maskId(client.id_number);
                    return masked ? (
                      <span className="font-mono text-sm font-semibold tracking-wide text-ink-primary">{masked}</span>
                    ) : (
                      <span className="text-sm text-ink-subtle">Not added</span>
                    );
                  },
                },
                /* 4. Rental type (driving arrangement) */
                {
                  header: "Rental Type",
                  accessorKey: "driving_arrangement",
                  meta: COL.label,
                  cell: ({ row }) => {
                    const client = row.original as any;
                    return <DrivingArrangementPill arrangement={client.driving_arrangement} />;
                  },
                },
                /* 5. Status */
                {
                  header: "Status",
                  accessorKey: "status",
                  meta: COL.status,
                  cell: ({ row }) => {
                    const client = row.original as any;
                    // Active with an expired licence shows as Inactive; the reason is in the tooltip.
                    return <StatusBadge look="label" {...clientStatusInfo(client)} />;
                  },
                },
                /* 6. Date joined — hides on a narrow table */
                {
                  header: "Date Joined",
                  accessorKey: "created_at",
                  meta: { ...COL.date, hideBelow: HIDE_BELOW.laptop } as ColumnMeta,
                  cell: ({ row }) => (
                    <span className="text-sm text-[var(--color-ink-muted)] whitespace-nowrap">
                      {formatDate(row.original.created_at)}
                    </span>
                  ),
                },
              ]}
              rowActions={getClientActions}
              getRowId={(client: any) => client.id}
              loading={loading}
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={filteredClients.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              viewMode="desktop"
            />
          </div>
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

      {/* ✅ Portal Invite Modal */}
      <Modal
        open={inviteModalOpen}
        onClose={() => {
          setInviteModalOpen(false);
          setInviteLink("");
          setCopySuccess(false);
        }}
        title="Portal Invite Sent"
        subtitle="We emailed the client a link to choose a password. It expires in 48 hours. You can also copy it and send it yourself."
        size="sm"
      >
        <div className="space-y-4">
          <div className="p-3 rounded-ui bg-[var(--color-bg)] border border-[var(--color-surface-border)] break-all text-xs font-mono text-[var(--color-ink)] max-h-32 overflow-y-auto">
            {inviteLink || "Generating link..."}
          </div>
          <button
            onClick={handleCopyLink}
            disabled={!inviteLink || isInviting}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-ui text-sm font-bold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {copySuccess ? (
              <>
                <CheckCircle size={16} weight="bold" /> Copied!
              </>
            ) : (
              <>
                <Copy size={16} weight="bold" /> Copy Link
              </>
            )}
          </button>
        </div>
      </Modal>
    </>
  );
}
