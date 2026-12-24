// src/components/super-admin/tenants/TenantsTable.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Buildings as Building2,
  Envelope as Mail,
  User,
  Phone,
  CreditCard,
  Archive,
  ArrowCounterClockwise as RotateCcw,
  ShieldWarning as ShieldAlert,
  Eye,
  Calendar,
  Clock,
  X,
  MagnifyingGlass as Search,
  CircleNotch as Loader2,
  Plus,
  Funnel as Filter,
} from "@phosphor-icons/react/ssr";
import type { Tenant } from "@/lib/types";
import TenantCardGrid from "@/components/tenants/TenantCardGrid";
import DataTable, { RowAction } from "@/components/ui/DataTable";
import OverlayPortal from "@/components/ui/OverlayPortal";
import ListToolbar from "@/components/ui/ListToolbar";
import MobilePageToolbar from "@/components/ui/MobilePageToolbar";
import type { FilterOption } from "@/components/ui/FilterDropdown";
import StatusBadge from "@/components/ui/StatusBadge";
import { AVATAR_TONE, SUBSCRIPTION_STATUS, type StatusInfo } from "@/lib/status";
import TableLink from "@/components/ui/TableLink";

const STATUS_OPTIONS: FilterOption[] = [
  { label: "Active", value: "ACTIVE" },
  { label: "Suspended", value: "SUSPENDED" },
  { label: "Needs Attention", value: "ATTENTION" },
  { label: "Vaulted", value: "VAULTED" },
];

interface TenantsTableProps {
  filteredTenants: Tenant[];
  loading: boolean;
  actionLoadingId: number | string | null;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  statusFilter: string;
  setStatusFilter: (status: string | null) => void;
  showArchived: boolean;
  setShowArchived: (show: boolean) => void;
  handleToggleSubscription: (tenant: Tenant) => void;
  handleArchive: (id: number | string) => void;
  handleRestore: (id: number | string) => void;
  handleSuspend: (id: number | string) => void;
  handleUnsuspend: (id: number | string) => void;
  handleExtendTrial: (tenantId: number | string, days: number) => void;
  handleCancelSubscription: (tenantId: number | string) => void;
  handleBulkExtendTrials: (days: number) => Promise<{ updated: number; days_added: number }>;
}

export function TenantsTable({
  filteredTenants,
  loading,
  actionLoadingId,
  searchQuery,
  setSearchQuery,
  statusFilter,
  setStatusFilter,
  showArchived,
  setShowArchived,
  handleToggleSubscription,
  handleArchive,
  handleRestore,
  handleSuspend,
  handleUnsuspend,
  handleExtendTrial,
  handleCancelSubscription,
  handleBulkExtendTrials,
}: TenantsTableProps) {
  const router = useRouter();

  // ✅ Modal state for extend trial (days input)
  const [extendModalOpen, setExtendModalOpen] = useState(false);
  const [extendTenant, setExtendTenant] = useState<Tenant | null>(null);
  const [extendDays, setExtendDays] = useState(30);
  const [bulkExtendOpen, setBulkExtendOpen] = useState(false);
  const [bulkExtendDays, setBulkExtendDays] = useState(30);
  const [bulkExtendLoading, setBulkExtendLoading] = useState(false);

  // ✅ Reusable actions for both TenantCardGrid and DataTable
  const getActions = (tenant: Tenant): RowAction<Tenant>[] => {
    const actions: RowAction<Tenant>[] = [
      {
        label: "View Details",
        icon: Eye,
        variant: "default",
        onClick: () => router.push(`/super-admin/agencies/${tenant.id}`),
      },
      {
        label: "Manage Subscription",
        icon: CreditCard,
        variant: "primary",
        onClick: () => handleToggleSubscription(tenant),
      },
    ];

    // ✅ Add trial management actions for active tenants
    const isTrial = tenant.subscription_status === "trial" || tenant.subscription_status === "starter_trial";
    const isActive = tenant.effective_status === "active" || tenant.subscription_status === "active";

    if (isTrial || isActive) {
      actions.push({
        label: "Extend Trial...",
        icon: Calendar,
        variant: "default",
        separator: true,
        onClick: () => {
          setExtendTenant(tenant);
          setExtendDays(30);
          setExtendModalOpen(true);
        },
      });
      actions.push({
        label: "Cancel Subscription",
        icon: Clock,
        variant: "danger",
        onClick: () => handleCancelSubscription(tenant.id),
      });
    }

    if (tenant.effective_status === "vaulted" || tenant.is_archived) {
      actions.push({
        label: "Restore Agency",
        icon: RotateCcw,
        variant: "default",
        separator: true,
        onClick: () => handleRestore(tenant.id),
      });
    } else if (
      tenant.effective_status === "suspended" ||
      tenant.suspended_at ||
      tenant.subscription_status === "suspended"
    ) {
      actions.push({
        label: "Unsuspend Agency",
        icon: RotateCcw,
        variant: "default",
        separator: true,
        onClick: () => handleUnsuspend(tenant.id),
      });
      actions.push({
        label: "Archive Agency",
        icon: Archive,
        variant: "danger",
        onClick: () => handleArchive(tenant.id),
      });
    } else {
      actions.push({
        label: "Suspend Agency",
        icon: ShieldAlert,
        variant: "default",
        separator: true,
        onClick: () => handleSuspend(tenant.id),
      });
      actions.push({
        label: "Archive Agency",
        icon: Archive,
        variant: "danger",
        onClick: () => handleArchive(tenant.id),
      });
    }

    return actions;
  };

  const tenantStatus = (tenant: Tenant): StatusInfo => {
    const status = tenant.effective_status;
    return status === "vaulted" || tenant.is_archived
      ? { label: "Vaulted", tone: "neutral", icon: Archive }
      : status === "suspended" || tenant.suspended_at || tenant.subscription_status === "suspended"
        ? SUBSCRIPTION_STATUS.suspended
        : status === "trial" || tenant.is_trial
          ? SUBSCRIPTION_STATUS.trial
          : status === "attention"
            ? { label: "Attention", tone: "warning", hint: "Needs a look from the platform team" }
            : SUBSCRIPTION_STATUS.active;
  };
  const getStatusBadge = (tenant: Tenant) => <StatusBadge {...tenantStatus(tenant)} />;
  /** The avatar takes the agency's status colour, the same as its Status pill. */
  const avatarFor = (tenant: Tenant) => {
    const info = tenantStatus(tenant);
    return { cls: AVATAR_TONE[info.tone], label: info.label };
  };

  const handleExtendTrialSubmit = async () => {
    if (!extendTenant || extendDays < 1 || extendDays > 365) return;
    await handleExtendTrial(extendTenant.id, extendDays);
    setExtendModalOpen(false);
    setExtendTenant(null);
  };

  const handleBulkExtendSubmit = async () => {
    if (bulkExtendDays < 1 || bulkExtendDays > 365) return;
    setBulkExtendLoading(true);
    try {
      await handleBulkExtendTrials(bulkExtendDays);
      setBulkExtendOpen(false);
    } finally {
      setBulkExtendLoading(false);
    }
  };

  const isVaultView = showArchived === true;
  const isEmptyVault = isVaultView && filteredTenants.length === 0;
  const isFiltering = searchQuery.trim() !== "" || statusFilter !== "ALL";

  return (
    <div className="space-y-4">
      {/* Phones: pinned bar once the page header scrolls away */}
      <MobilePageToolbar
        mobileOnly
        flush={false}
        search={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search name, email or KRA PIN..."
        segments={[
          { id: "active", label: "Active", icon: Building2 },
          { id: "archived", label: "Vault", icon: Archive },
        ]}
        segment={showArchived ? "archived" : "active"}
        onSegmentChange={(id) => setShowArchived(id === "archived")}
        filters={[
          {
            id: "tenant-status-mobile",
            label: "Status",
            options: STATUS_OPTIONS,
            value: statusFilter === "ALL" ? null : statusFilter,
            onChange: setStatusFilter,
            icon: Filter,
          },
        ]}
        primaryAction={
          <div className="flex gap-2">
            {!isVaultView && (
              <button
                type="button"
                onClick={() => setBulkExtendOpen(true)}
                disabled={loading || bulkExtendLoading}
                className="flex-1 h-10 rounded-ui border border-[var(--color-surface-border)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-hover)] text-[var(--color-ink)] text-sm font-bold flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Calendar size={16} aria-hidden="true" />
                Extend Trials
              </button>
            )}
            <button
              type="button"
              onClick={() => router.push("/super-admin/agencies/new")}
              className="flex-1 h-10 rounded-ui bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-sm active:scale-[0.99]"
            >
              <Plus size={16} weight="bold" aria-hidden="true" />
              Onboard New
            </button>
          </div>
        }
      />
      <div className="hidden md:block bg-[var(--color-surface)] rounded-ui border border-[var(--color-surface-border)] shadow-[var(--shadow-card)]">
        <ListToolbar
          viewMode={showArchived ? "archived" : "active"}
          onViewModeChange={(mode) => setShowArchived(mode === "archived")}
          search={searchQuery}
          onSearchChange={setSearchQuery}
          searchPlaceholder="Search by name, email or KRA PIN..."
          filterId="tenant-status"
          filterLabel="Status"
          filterValue={statusFilter === "ALL" ? null : statusFilter}
          onFilterChange={setStatusFilter}
          filterOptions={STATUS_OPTIONS}
          filterIcon={Filter}
          extraActions={
            !isVaultView && (
              <button
                type="button"
                onClick={() => setBulkExtendOpen(true)}
                disabled={loading || bulkExtendLoading}
                className="h-10 px-4 rounded-ui border border-[var(--color-surface-border)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-hover)] text-[var(--color-ink)] text-sm font-bold flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
              >
                <Calendar size={16} aria-hidden="true" />
                Extend All Trials
              </button>
            )
          }
          action={
            <button
              type="button"
              onClick={() => router.push("/super-admin/agencies/new")}
              className="w-full sm:w-auto h-10 px-4 rounded-ui bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-sm active:scale-[0.98]"
            >
              <Plus size={16} weight="bold" aria-hidden="true" />
              Onboard New
            </button>
          }
        />
      </div>

      {/* ✅ MOBILE: TenantCardGrid with Sharp Edges */}
      <div className="block md:hidden">
        {isEmptyVault ? (
          <div className="bg-[var(--color-surface)] border border-[var(--color-surface-border)] shadow-[var(--shadow-card)] p-12 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 bg-[var(--color-surface-hover)] border border-[var(--color-surface-border)] flex items-center justify-center mb-4">
              <Archive size={32} className="text-[var(--color-ink-subtle)]" aria-hidden="true" />
            </div>
            <h3 className="text-base font-bold text-[var(--color-ink)] mb-2">Vault is Empty</h3>
            <p className="text-sm text-[var(--color-ink-muted)] max-w-md">
              No agencies have been archived. Archived agencies will appear here and can be restored at any time.
            </p>
          </div>
        ) : (
          <TenantCardGrid
            data={filteredTenants}
            getCardId={(tenant) => tenant.id}
            compact={true}
            showGlassEffect={true}
            containerClassName="px-0 py-0"
            rowActions={getActions}
            renderCardHeader={({ item }) => (
              <div className="flex items-center justify-between w-full">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div
                    className={`w-10 h-10 rounded-ui border flex items-center justify-center flex-shrink-0 ${avatarFor(item).cls}`}
                    title={avatarFor(item).label}
                  >
                    <Building2 size={18} aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-[var(--color-ink)] truncate">{item.name}</div>
                    <div className="flex items-center gap-1.5 text-xs text-[var(--color-ink-muted)] mt-0.5 truncate">
                      <Mail size={12} className="flex-shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.email}</span>
                    </div>
                    {item.profile?.tax_number && (
                      <div className="text-2xs text-[var(--color-ink-subtle)] font-mono mt-0.5">
                        PIN: {item.profile.tax_number}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex-shrink-0">{getStatusBadge(item)}</div>
              </div>
            )}
            renderCardBody={({ item }) => (
              <div className="mt-3 pt-3 border-t border-[var(--color-surface-border)]/60 flex items-center justify-between gap-2 text-xs text-[var(--color-ink-muted)]">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-1.5 truncate">
                    <User size={12} className="text-[var(--color-ink-subtle)] flex-shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.admin_name || "Not Set"}</span>
                  </div>
                  <div className="flex items-center gap-1.5 truncate">
                    <Phone size={12} className="text-[var(--color-ink-subtle)] flex-shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.admin_phone || "—"}</span>
                  </div>
                </div>
                <div className="flex-shrink-0">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 bg-[var(--color-surface-hover)] text-[var(--color-ink-muted)] border border-[var(--color-surface-border)]">
                    <CreditCard size={12} aria-hidden="true" />
                    {item.plan || "Starter"}
                  </span>
                </div>
              </div>
            )}
          />
        )}
      </div>

      {/* ✅ DESKTOP: loading → empty → DataTable */}
      <div className="hidden md:block">
        {loading ? (
          <div className="border border-[var(--color-surface-border)] rounded-ui bg-[var(--color-surface)] p-12 flex items-center justify-center gap-2 text-[var(--color-ink-muted)]">
            <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
            Loading agencies...
          </div>
        ) : filteredTenants.length === 0 ? (
          <div className="border border-[var(--color-surface-border)] rounded-ui bg-[var(--color-surface)] p-12 text-center">
            <div className="w-16 h-16 rounded-ui bg-[var(--color-surface-hover)] border border-[var(--color-surface-border)] flex items-center justify-center mx-auto mb-4">
              {isEmptyVault ? (
                <Archive size={24} className="text-[var(--color-ink-subtle)]" aria-hidden="true" />
              ) : isFiltering ? (
                <Search size={24} className="text-[var(--color-ink-subtle)]" aria-hidden="true" />
              ) : (
                <Building2 size={24} className="text-[var(--color-ink-subtle)]" aria-hidden="true" />
              )}
            </div>
            <h3 className="text-base font-bold text-[var(--color-ink)] mb-2">
              {isEmptyVault ? "Vault is Empty" : isFiltering ? "No agencies found" : "No agencies yet"}
            </h3>
            <p className="text-sm text-[var(--color-ink-muted)] max-w-md mx-auto">
              {isEmptyVault
                ? "No agencies have been archived. Archived agencies will appear here and can be restored at any time."
                : isFiltering
                  ? "Try adjusting your search query or filters."
                  : "Agencies will appear here once they are created."}
            </p>
          </div>
        ) : (
          <DataTable
            data={filteredTenants}
            columns={[
              {
                header: "Organization",
                accessorKey: "name",
                cell: ({ row }) => {
                  const tenant = row.original;
                  return (
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-10 h-10 rounded-ui border flex items-center justify-center flex-shrink-0 mt-0.5 ${avatarFor(tenant).cls}`}
                        title={avatarFor(tenant).label}
                      >
                        <Building2 size={18} aria-hidden="true" />
                      </div>
                      <div>
                        <TableLink href={`/super-admin/agencies/${tenant.id}`}>
                          {tenant.name}
                        </TableLink>
                        <div className="flex items-center gap-1.5 text-xs text-[var(--color-ink-muted)] mt-0.5">
                          <Mail size={12} aria-hidden="true" /> {tenant.email}
                        </div>
                        {tenant.profile?.tax_number && (
                          <div className="text-2xs text-[var(--color-ink-subtle)] font-mono mt-0.5">
                            PIN: {tenant.profile.tax_number}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                },
              },
              {
                header: "Admin Contact",
                accessorKey: "admin_name",
                cell: ({ row }) => (
                  <div className="space-y-1.5 text-xs text-[var(--color-ink-muted)]">
                    <div className="flex items-center gap-1.5">
                      <User size={12} className="text-[var(--color-ink-subtle)]" aria-hidden="true" />
                      <span>{row.original.admin_name || "Not Set"}</span>
                    </div>
                    {row.original.admin_phone ? (
                      <TableLink
                        variant="contact"
                        href={`tel:${String(row.original.admin_phone).replace(/\s/g, "")}`}
                        leading={<Phone size={12} className="flex-shrink-0 text-ink-subtle" aria-hidden="true" />}
                      >
                        {row.original.admin_phone}
                      </TableLink>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <Phone size={12} className="text-[var(--color-ink-subtle)]" aria-hidden="true" />
                        <span>—</span>
                      </div>
                    )}
                  </div>
                ),
              },
              {
                header: "Plan",
                accessorKey: "plan",
                cell: ({ row }) => (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 bg-[var(--color-surface-hover)] text-[var(--color-ink-muted)] border border-[var(--color-surface-border)]">
                    <CreditCard size={12} aria-hidden="true" />
                    {row.original.plan || "Starter"}
                  </span>
                ),
              },
              {
                header: "Status",
                accessorKey: "effective_status",
                cell: ({ row }) => getStatusBadge(row.original),
              },
            ]}
            rowActions={getActions}
            getRowId={(tenant) => tenant.id}
            onRowClick={(tenant) => router.push(`/super-admin/agencies/${tenant.id}`)}
          />
        )}
      </div>

      {/* ✅ EXTEND TRIAL MODAL (per-tenant) */}
      {extendModalOpen && extendTenant && (
        <OverlayPortal onClose={() => setExtendModalOpen(false)}>
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm lg:backdrop-blur-none animate-in fade-in animate-duration-200">
            <div className="bg-[var(--color-surface)] border border-[var(--color-surface-border)] shadow-[var(--shadow-lg)] rounded-ui max-w-md w-full animate-in slide-in-from-bottom-4 animate-duration-300">
              <div className="flex items-center justify-between p-5 border-b border-[var(--color-surface-border)]">
                <div>
                  <h3 className="text-base font-bold text-[var(--color-ink)]">Extend Trial</h3>
                  <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">{extendTenant.name}</p>
                </div>
                <button
                  onClick={() => setExtendModalOpen(false)}
                  className="p-2 rounded-ui hover:bg-[var(--color-surface-hover)] transition-colors"
                >
                  <X size={16} className="text-[var(--color-ink-muted)]" aria-hidden="true" />
                </button>
              </div>
              <div className="p-5 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-[var(--color-ink-muted)] mb-2">
                    Extension Duration (Days)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={365}
                    value={extendDays}
                    onChange={(e) => setExtendDays(Number(e.target.value))}
                    className="w-full px-4 py-2.5 rounded-ui border border-[var(--color-surface-border)] bg-[var(--color-surface)] text-[var(--color-ink)] focus:ring-2 focus:ring-[var(--color-primary)]/20 focus:border-[var(--color-primary)] outline-none transition-all text-sm"
                    placeholder="30"
                  />
                  <p className="text-xs text-[var(--color-ink-muted)] mt-1.5">
                    Add 1-365 days to the current trial period.
                  </p>
                </div>
                <div className="flex gap-2.5 pt-2">
                  <button
                    onClick={() => setExtendModalOpen(false)}
                    className="flex-1 px-4 py-2.5 rounded-ui border border-[var(--color-surface-border)] text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-hover)] transition-all text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleExtendTrialSubmit}
                    disabled={actionLoadingId === extendTenant.id || extendDays < 1 || extendDays > 365}
                    className="flex-1 px-4 py-2.5 rounded-ui bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed text-xs font-bold"
                  >
                    Extend {extendDays} Days
                  </button>
                </div>
              </div>
            </div>
          </div>
        </OverlayPortal>
      )}

      {/* ✅ BULK EXTEND MODAL (all trials) */}
      {bulkExtendOpen && (
        <OverlayPortal onClose={() => setBulkExtendOpen(false)}>
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm lg:backdrop-blur-none animate-in fade-in animate-duration-200">
            <div className="bg-[var(--color-surface)] border border-[var(--color-surface-border)] shadow-[var(--shadow-lg)] rounded-ui max-w-md w-full animate-in slide-in-from-bottom-4 animate-duration-300">
              <div className="flex items-center justify-between p-5 border-b border-[var(--color-surface-border)]">
                <div>
                  <h3 className="text-base font-bold text-[var(--color-ink)]">Extend All Trials</h3>
                  <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">
                    This will affect all active trial subscriptions.
                  </p>
                </div>
                <button
                  onClick={() => setBulkExtendOpen(false)}
                  className="p-2 rounded-ui hover:bg-[var(--color-surface-hover)] transition-colors"
                >
                  <X size={16} className="text-[var(--color-ink-muted)]" aria-hidden="true" />
                </button>
              </div>
              <div className="p-5 space-y-4">
                <div className="p-3.5 rounded-ui bg-[var(--color-warning-bg)] border border-[var(--color-warning-border)]">
                  <p className="text-xs font-semibold text-[var(--color-warning-text)]">
                    ⚠️ This action extends all active trials. Use with caution.
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[var(--color-ink-muted)] mb-2">
                    Extension Duration (Days)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={365}
                    value={bulkExtendDays}
                    onChange={(e) => setBulkExtendDays(Number(e.target.value))}
                    className="w-full px-4 py-2.5 rounded-ui border border-[var(--color-surface-border)] bg-[var(--color-surface)] text-[var(--color-ink)] focus:ring-2 focus:ring-[var(--color-primary)]/20 focus:border-[var(--color-primary)] outline-none transition-all text-sm"
                    placeholder="30"
                  />
                </div>
                <div className="flex gap-2.5 pt-2">
                  <button
                    onClick={() => setBulkExtendOpen(false)}
                    disabled={bulkExtendLoading}
                    className="flex-1 px-4 py-2.5 rounded-ui border border-[var(--color-surface-border)] text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-hover)] transition-all disabled:opacity-50 text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleBulkExtendSubmit}
                    disabled={bulkExtendLoading || bulkExtendDays < 1 || bulkExtendDays > 365}
                    className="flex-1 px-4 py-2.5 rounded-ui bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed text-xs font-bold"
                  >
                    {bulkExtendLoading ? "Extending..." : `Extend All +${bulkExtendDays} Days`}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </OverlayPortal>
      )}
    </div>
  );
}
