// src/hooks/tenants/useTenantsList.ts
import { APP_MESSAGES, APP_MESSAGE_TEMPLATES } from "@/lib/app-messages";
import { useState, useMemo, useCallback, useRef } from "react";
import toast from "@/lib/notifications";
import { tenantsApi } from "@/lib/api/tenants";
import type { Tenant } from "@/lib/types";
import { useLiveRefresh } from "@/hooks/useLiveRefresh";
import { useLoadOnChange } from "@/hooks/useLoadOnChange";

// ✅ All destructive actions flow through the same confirmation modal pipeline.
// No more window.confirm() (which violates no-alert ESLint rule).
export interface PendingDestructiveAction {
  type: "suspend" | "archive" | "unsuspend" | "restore" | "cancel_subscription";
  tenant: Tenant;
}

export const useTenantsList = () => {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState<number | string | null>(null);

  // Modal state for all lifecycle actions (routed to ConfirmDestructiveModal)
  const [pending, setPending] = useState<PendingDestructiveAction | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [showArchived, setShowArchived] = useState(false);

  // ✅ Fetch with proper params (backend does the scoping)
  // Typing fires a reload per keystroke; only the newest reply may land.
  const latestRequest = useRef(0);
  const fetchTenants = useCallback(
    async (silent = false) => {
      const request = ++latestRequest.current;
      if (!silent) setLoading(true);
      try {
        const data = await tenantsApi.list({
          page: 1,
          page_size: 200,
          search: searchQuery || undefined,
          status: statusFilter !== "ALL" ? (statusFilter as any) : undefined,
          show_archived: showArchived,
        });
        if (request !== latestRequest.current) return;
        setTenants(data);
      } catch (error: any) {
        if (!silent && request === latestRequest.current)
          toast.error(error?.response?.data?.detail || error?.message || APP_MESSAGES.toastFailedToLoadTenantDirectory);
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [searchQuery, statusFilter, showArchived]
  );

  useLoadOnChange(fetchTenants);

  useLiveRefresh(fetchTenants, true, ["tenants", "subscriptions"]);

  // ✅ Client-side filtering is now minimal (backend does the heavy lifting)
  const filteredTenants = useMemo(() => {
    return tenants.filter((tenant) => {
      const kraPin = tenant.profile?.tax_number || "";
      const matchesSearch =
        tenant.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tenant.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        kraPin.toLowerCase().includes(searchQuery.toLowerCase());

      return matchesSearch;
    });
  }, [tenants, searchQuery]);

  // ── SUBSCRIPTION TOGGLE ─────────────────────────────────────────────────
  const handleToggleSubscription = async (tenant: Tenant) => {
    setActionLoadingId(tenant.id);
    try {
      const isCurrentlyActive = tenant.subscription_status === "active";
      if (isCurrentlyActive) {
        await tenantsApi.update(tenant.id, { subscription_status: "past_due" });
        toast.success(APP_MESSAGES.toastSubscriptionDeactivated);
      } else {
        await tenantsApi.update(tenant.id, { subscription_status: "active" });
        toast.success(APP_MESSAGES.toastSubscriptionActivated);
      }
      await fetchTenants(true);
    } catch (error: any) {
      toast.error(error?.response?.data?.detail || error?.message || APP_MESSAGES.toastSubscriptionToggleFailed);
    } finally {
      setActionLoadingId(null);
    }
  };

  // ── SUSPEND (routes through confirmation modal) ─────────────────────────
  const handleSuspend = (tenantId: number | string) => {
    const tenant = tenants.find((t) => t.id === tenantId);
    if (!tenant) return;
    setPending({ type: "suspend", tenant });
  };

  // ── UNSUSPEND (routes through confirmation modal — no more window.confirm)
  const handleUnsuspend = (tenantId: number | string) => {
    const tenant = tenants.find((t) => t.id === tenantId);
    if (!tenant) return;
    setPending({ type: "unsuspend", tenant });
  };

  // ── ARCHIVE / VAULT (routes through confirmation modal) ─────────────────
  const handleArchive = (tenantId: number | string) => {
    const tenant = tenants.find((t) => t.id === tenantId);
    if (!tenant) return;
    setPending({ type: "archive", tenant });
  };

  // ── RESTORE FROM VAULT (routes through confirmation modal — no more window.confirm)
  const handleRestore = (tenantId: number | string) => {
    const tenant = tenants.find((t) => t.id === tenantId);
    if (!tenant) return;
    setPending({ type: "restore", tenant });
  };

  // ── CANCEL SUBSCRIPTION (routes through confirmation modal) ─────────────
  const handleCancelSubscription = (tenantId: number | string) => {
    const tenant = tenants.find((t) => t.id === tenantId);
    if (!tenant) return;
    setPending({ type: "cancel_subscription", tenant });
  };

  // ── EXTEND TRIAL (direct action, no confirmation needed) ─────────────────
  const handleExtendTrial = async (tenantId: number | string, days: number) => {
    setActionLoadingId(tenantId);
    try {
      // Fetch the subscription for this tenant
      const subscription = await tenantsApi.getSubscriptionsForTenant(tenantId);
      if (!subscription) {
        toast.error(APP_MESSAGES.noTenantSubscription);
        return;
      }

      // Extend the trial
      await tenantsApi.extendTrial(subscription.id, { days });
      toast.success(
        APP_MESSAGE_TEMPLATES.trialExtended(
          days,
          tenants.find((t) => t.id === tenantId)?.name || APP_MESSAGES.toastTenant2
        )
      );
      await fetchTenants(true);
    } catch (error: any) {
      toast.error(error?.response?.data?.detail || error?.message || APP_MESSAGES.toastFailedToExtendTrial);
    } finally {
      setActionLoadingId(null);
    }
  };

  // ── BULK EXTEND ALL TRIALS (direct action, returns result for UI) ────────
  const handleBulkExtendTrials = async (days: number): Promise<{ updated: number; days_added: number }> => {
    setActionLoadingId("bulk");
    try {
      const result = await tenantsApi.bulkExtendTrials({ days });
      toast.success(APP_MESSAGE_TEMPLATES.activeTrialsExtended(result.updated, days));
      await fetchTenants(true);
      return result;
    } catch (error: any) {
      toast.error(error?.response?.data?.detail || error?.message || APP_MESSAGES.toastFailedToExtendTrials);
      throw error;
    } finally {
      setActionLoadingId(null);
    }
  };

  // ── EXECUTE PENDING ACTION (after confirmation modal confirmation) ──────
  const executePending = async () => {
    if (!pending) return;
    const { type, tenant } = pending;
    setActionLoadingId(tenant.id);
    try {
      if (type === "suspend") {
        await tenantsApi.suspend(tenant.id, { reason: "Suspended by super-admin" });
        toast.success(APP_MESSAGE_TEMPLATES.tenantSuspended(tenant.name));
      } else if (type === "archive") {
        await tenantsApi.archive(tenant.id, { reason: "Archived by super-admin" });
        toast.success(APP_MESSAGE_TEMPLATES.tenantMovedToVault(tenant.name));
      } else if (type === "unsuspend") {
        await tenantsApi.activate(tenant.id, { note: "Unsuspended by super-admin" });
        toast.success(APP_MESSAGE_TEMPLATES.tenantUnsuspended(tenant.name));
      } else if (type === "restore") {
        await tenantsApi.restore(tenant.id, { note: "Restored from vault by super-admin" });
        toast.success(APP_MESSAGE_TEMPLATES.tenantRestored(tenant.name));
      } else if (type === "cancel_subscription") {
        // Fetch the subscription for this tenant
        const subscription = await tenantsApi.getSubscriptionsForTenant(tenant.id);
        if (!subscription) {
          toast.error(APP_MESSAGES.noTenantSubscription);
          setPending(null);
          return;
        }
        // Cancel the subscription
        await tenantsApi.cancelSubscription(subscription.id);
        toast.success(APP_MESSAGE_TEMPLATES.tenantSubscriptionCancelled(tenant.name));
      }
      setPending(null);
      await fetchTenants(true);
    } catch (error: any) {
      toast.error(error?.response?.data?.detail || error?.message || APP_MESSAGES.toastActionFailed);
    } finally {
      setActionLoadingId(null);
    }
  };

  return {
    tenants,
    filteredTenants,
    loading,
    actionLoadingId,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter: (value: string | null) => setStatusFilter(value || "ALL"),
    showArchived,
    setShowArchived,
    fetchTenants,
    handleToggleSubscription,
    handleSuspend,
    handleUnsuspend,
    handleArchive,
    handleRestore,
    handleExtendTrial,
    handleCancelSubscription,
    handleBulkExtendTrials,
    // Modal control surface
    pending,
    setPending,
    executePending,
  };
};
