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
import VerifiedClientBadge from "@/components/client/VerifiedClientBadge";
import ClientStatusPill from "@/components/client/ClientStatusPill";
import DrivingArrangementPill from "@/components/client/DrivingArrangementPill";
import Modal from "@/components/ui/Modal";
import { clientsApi } from "@/lib/api/clients";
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

/** Avatar color + tooltip — suspended beats arrangement (red); otherwise arrangement-based. */
const getAvatarByArrangement = (arrangement?: string | null, status?: string | null) => {
  if (status === "suspended") {
    return {
      cls: "bg-rose-500/10 border-rose-500/20 text-rose-600 dark:text-rose-400",
      tooltip: "Suspended. Archive or reactivate client.",
    };
  }
  if (arrangement === "chauffeur") {
    return {
      cls: "bg-purple-500/10 border-purple-500/20 text-purple-600 dark:text-purple-400",
      tooltip: "Chauffeur",
    };
  }
  if (arrangement === "own_driver") {
    return {
      cls: "bg-blue-500/10 border-blue-500/20 text-blue-600 dark:text-blue-400",
      tooltip: "Own Driver",
    };
  }
  if (arrangement === "self_drive") {
    return {
      cls: "bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400",
      tooltip: "Self Drive",
    };
  }
  return {
    cls: "bg-[var(--color-surface-hover)] border-[var(--color-surface-border)] text-[var(--color-ink-subtle)]",
    tooltip: "Waiting for arrangement",
  };
};

/** Licence state — classified from dl_expiry; falls back to n/a vs Not provided. */
const licenseState = (client: any) => {
  if (client.dl_expiry) {
    const days = Math.ceil((new Date(client.dl_expiry).getTime() - Date.now()) / 86400000);
    if (days < 0) return { label: "Expired", cls: "text-rose-600 dark:text-rose-400" };
    if (days <= 30) return { label: `Expires in ${days}d`, cls: "text-amber-600 dark:text-amber-400" };
    return { label: "Valid", cls: "text-emerald-600 dark:text-emerald-400" };
  }
  const isNonDrive = client.driving_arrangement === "own_driver" || client.driving_arrangement === "chauffeur";
  if (isNonDrive) return { label: "—", cls: "text-[var(--color-ink-subtle)]" };
  return { label: "Not provided", cls: "text-[var(--color-ink-subtle)] italic" };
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
      const res = await clientsApi.inviteToPortal({ client_id: clientId, channel: "sms" });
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
      navigator.clipboard.writeText(inviteLink);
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
      <div className="hidden md:block bg-[var(--color-surface)] rounded-2xl border border-[var(--color-surface-border)] shadow-[var(--shadow-card)] animate-in fade-in duration-300">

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
          <div className="rounded-b-2xl overflow-hidden">
            <DataTable
              data={paginatedClients}
              columns={[
                /* 1. Client — fixed 300px */
                {
                  header: "Full Name",
                  accessorKey: "full_name",
                  meta: { width: 300 } as ColumnMeta,
                  cell: ({ row }) => {
                    const client = row.original as any;
                    const avatar = getAvatarByArrangement(client.driving_arrangement, client.status);
                    const tooltipParts = [client.full_name, client.email].filter(Boolean) as string[];
                    const tooltip = tooltipParts.length > 0 ? tooltipParts.join("\n") : undefined;

                    return (
                      <div className="flex items-center gap-3 min-w-0" title={tooltip}>
                        <div
                          className={`w-9 h-9 rounded-full border flex items-center justify-center shrink-0 transition-colors ${avatar.cls}`}
                          title={avatar.tooltip}
                        >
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
                        </div>
                      </div>
                    );
                  },
                },
                /* 2. Phone — flex */
                {
                  header: "Phone Number",
                  accessorKey: "phone",
                  meta: { flex: true, minWidth: 150 } as ColumnMeta,
                  cell: ({ row }) => (
                    <div className="flex items-center gap-2 text-sm text-[var(--color-ink)]">
                      <Phone size={12} className="text-[var(--color-ink-subtle)] flex-shrink-0" aria-hidden="true" />
                      <span className="font-medium">{row.original.phone}</span>
                    </div>
                  ),
                },
                /* 3. Arrangement — 150px */
                {
                  header: "Arrangement",
                  accessorKey: "driving_arrangement",
                  meta: { width: 150 } as ColumnMeta,
                  cell: ({ row }) => {
                    const client = row.original as any;
                    return <DrivingArrangementPill arrangement={client.driving_arrangement} />;
                  },
                },
                /* 4. National ID — 140px — MASKED — prefer backend masked field, else client-side mask */
                {
                  header: "ID Number",
                  accessorKey: "id_number",
                  meta: { width: 140 } as ColumnMeta,
                  cell: ({ row }) => {
                    const client = row.original as any;
                    const masked = client.id_number_masked ?? maskId(client.id_number);
                    return masked ? (
                      <span className="text-[13px] font-semibold text-[var(--color-ink)] tracking-wide font-mono">
                        {masked}
                      </span>
                    ) : (
                      <span className="text-[13px] text-[var(--color-ink-subtle)] italic">Not provided</span>
                    );
                  },
                },
                /* 5. License — 140px — status only */
                {
                  header: "Driving License",
                  accessorKey: "dl_expiry",
                  meta: { width: 140 } as ColumnMeta,
                  cell: ({ row }) => {
                    const client = row.original as any;
                    const state = licenseState(client);
                    return (
                      <span className={`text-[13px] font-semibold ${state.cls}`}>
                        {state.label}
                      </span>
                    );
                  },
                },
                /* 6. Status — 120px */
                {
                  header: "Status",
                  accessorKey: "status",
                  meta: { width: 120 } as ColumnMeta,
                  cell: ({ row }) => {
                    const client = row.original as any;
                    return <ClientStatusPill status={client.status} />;
                  },
                },
                /* 7. Date Joined — 130px */
                {
                  header: "Date Joined",
                  accessorKey: "created_at",
                  meta: { width: 130 } as ColumnMeta,
                  cell: ({ row }) => (
                    <span className="text-[13px] text-[var(--color-ink-muted)] whitespace-nowrap">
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
        title="Portal Invite Link"
        subtitle="Send this secure link to the client via WhatsApp or SMS. It expires in 48 hours."
        size="sm"
      >
        <div className="space-y-4">
          <div className="p-3 rounded-lg bg-[var(--color-bg)] border border-[var(--color-surface-border)] break-all text-xs font-mono text-[var(--color-ink)] max-h-32 overflow-y-auto">
            {inviteLink || "Generating link..."}
          </div>
          <button
            onClick={handleCopyLink}
            disabled={!inviteLink || isInviting}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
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
