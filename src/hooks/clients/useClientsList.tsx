"use client";

import { APP_MESSAGES } from "@/lib/app-messages";
import { confirmAction } from "@/lib/utils/confirmAction";
import { useState, useEffect, useMemo, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { usePathname } from "next/navigation";
import { clientsApi } from "@/lib/api/clients";
import { buildCurrentOriginUrl } from "@/lib/public-links";
import type { Client } from "@/lib/types";
import toast from "@/lib/notifications";
import { useLiveRefresh } from "@/hooks/useLiveRefresh";
import { useLoadOnChange } from "@/hooks/useLoadOnChange";
import { useRememberedList } from "@/hooks/useRememberedList";
import { recallPage } from "@/lib/page-memory";
import { shownClientStatus } from "@/lib/clients/shownStatus";
import { phoneMatches } from "@/lib/phone";
import { useAuth } from "@/context/auth-context";
import { useDashboardBookings } from "@/hooks/dashboard/dashboardQueries";
import { licenceAlerts } from "@/lib/attention/rules";
import { copyText } from "@/lib/utils/clipboard";

type ViewMode = "active" | "vault";

export function useClientsList() {
  const [view, setView] = useState<ViewMode>("active");
  // Remembered between visits: coming back shows the last list at once.
  const { items: clients, setItems: setClients, isRemembered } = useRememberedList<Client>(`clients:${view}`);
  const [loading, setLoading] = useState(() => recallPage("clients:active") === undefined);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  const [openDropdownId, setOpenDropdownId] = useState<number | null>(null);
  const pathname = usePathname();

  const pageSize = 10;

  // ✅ FIX: Added 'silent' parameter. Background polls skip loading state and error toasts.
  const fetchClients = useCallback(
    async (silent = false) => {
      // Something already on screen (remembered) → refresh quietly.
      const loud = !silent && !isRemembered();
      if (loud) setLoading(true);
      try {
        // The Clients page also lists Invited clients (link sent, not filled in).
        const data =
          view === "active" ? await clientsApi.list({ include_invited: true }) : await clientsApi.listArchived();
        setClients(data);
      } catch {
        // Only show error toasts on manual fetches, not silent background polls
        if (loud) {
          toast.error(APP_MESSAGES.toastFailedToLoadClients);
        }
      } finally {
        if (loud) setLoading(false);
      }
    },
    [view, isRemembered, setClients]
  );

  // Re-reads quietly when clients change anywhere.
  useLiveRefresh(fetchClients, pathname === "/dashboard/clients", ["clients"]);

  // First load shows loading; filter/search/tab changes reload quietly.
  useLoadOnChange(fetchClients);

  // ✅ Event listeners (SILENT) - Client events from other tabs/modals
  useEffect(() => {
    const handleClientEvent = () => {
      if (pathname === "/dashboard/clients") {
        fetchClients(true);
      }
    };

    window.addEventListener("client:created", handleClientEvent);
    window.addEventListener("client:invite:created", handleClientEvent);

    return () => {
      window.removeEventListener("client:created", handleClientEvent);
      window.removeEventListener("client:invite:created", handleClientEvent);
    };
  }, [pathname, fetchClients]);

  // "Licence problem" = the Dashboard's Needs Attention rule (it needs bookings:
  // a licence that runs out before an upcoming trip ends). Shared, cached query.
  const { user } = useAuth();
  const bookingsQuery = useDashboardBookings({ userId: user?.id, tenantId: user?.tenant_id ?? undefined });
  const licenceIds = useMemo(
    () => new Set(licenceAlerts(clients, bookingsQuery.data ?? []).map((c) => c.id)),
    [clients, bookingsQuery.data]
  );

  // "With bookings": a confirmed or active booking (same rule as the avatar's booking ring).
  const bookedIds = useMemo(
    () =>
      new Set(
        (bookingsQuery.data ?? [])
          .filter((b) => b.status === "confirmed" || b.status === "active")
          .map((b) => b.client_id)
      ),
    [bookingsQuery.data]
  );

  // "Owes money": open invoices with something left to pay (the server adds them up).
  // The "invoices" tag re-reads it when invoices or payments change (lib/live/tags.ts).
  const owingQuery = useQuery({
    queryKey: ["clients-owing", user?.tenant_id, "invoices"],
    queryFn: () => clientsApi.owing(),
    enabled: view === "active",
  });
  const owingIds = useMemo(() => new Set((owingQuery.data ?? []).map((o) => o.client_id)), [owingQuery.data]);

  // ✅ SINGLE SOURCE OF TRUTH: All filtering happens here, exactly once.
  const filteredClients = useMemo(() => {
    let result = clients;
    if (view === "active" && statusFilter === "invited") {
      result = result.filter((c) => c.is_invited);
    } else if (view === "active" && statusFilter === "licence_problem") {
      result = result.filter((c) => licenceIds.has(c.id));
    } else if (view === "active" && statusFilter === "owes_money") {
      result = result.filter((c) => !c.is_invited && owingIds.has(c.id));
    } else if (view === "active" && statusFilter === "has_booking") {
      result = result.filter((c) => bookedIds.has(c.id));
    } else if (view === "active" && statusFilter) {
      // The shown status: Active clients with an expired licence count as Inactive.
      result = result.filter((c) => !c.is_invited && shownClientStatus(c) === statusFilter);
    }
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (c) =>
          c.full_name.toLowerCase().includes(q) ||
          c.first_name?.toLowerCase().includes(q) ||
          c.last_name?.toLowerCase().includes(q) ||
          c.email?.toLowerCase().includes(q) ||
          phoneMatches(c.phone, q) ||
          c.id_number?.toLowerCase().includes(q) ||
          c.dl_number?.toLowerCase().includes(q)
      );
    }
    return result;
  }, [clients, view, statusFilter, search, licenceIds, bookedIds, owingIds]);

  // ✅ Desktop pagination slicing
  const totalPages = Math.max(1, Math.ceil(filteredClients.length / pageSize));
  const paginatedClients = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredClients.slice(start, start + pageSize);
  }, [filteredClients, currentPage, pageSize]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter, view]);

  const totalClients = clients.length;
  const activeClients = clients.filter((c) => shownClientStatus(c) === "active").length;
  const inactiveClients = clients.filter((c) => shownClientStatus(c) === "inactive").length;
  const suspendedClients = clients.filter((c) => c.status === "suspended").length;
  // Invited rows are "pending" on file but counted on their own.
  const pendingClients = clients.filter((c) => c.status === "pending" && !c.is_invited).length;
  const invitedClients = clients.filter((c) => c.is_invited).length;
  const bookedClients = clients.filter((c) => bookedIds.has(c.id)).length;
  const owingClients = clients.filter((c) => !c.is_invited && owingIds.has(c.id)).length;

  const handleVerify = async (clientId: number) => {
    setActionLoadingId(clientId);
    try {
      const result = await clientsApi.startVerification(clientId);
      const verificationLink = buildCurrentOriginUrl(result.verification_link);
      toast.success(
        (t) => (
          <div className="flex flex-col gap-2">
            <span className="font-semibold text-sm">{APP_MESSAGES.toastVerificationLinkGeneratedWithExclamation}</span>
            <code className="text-2xs bg-black/5 dark:bg-white/10 p-1.5 rounded-ui break-all font-mono">
              {verificationLink}
            </code>
            <button
              onClick={() => {
                copyText(verificationLink);
                toast.dismiss(t.id);
                toast.success(APP_MESSAGES.linkCopied);
              }}
              className="text-xs font-bold text-[var(--color-primary)] hover:underline text-left w-fit"
            >
              {APP_MESSAGES.toastClickToCopyLink}
            </button>
          </div>
        ),
        { duration: 6000 }
      );
      // Re-read quietly: the list and scroll stay put.
      await fetchClients(true);
    } catch (error: any) {
      toast.error(
        error.response?.data?.message || error.response?.data?.detail || APP_MESSAGES.toastFailedToStartVerification
      );
    } finally {
      setActionLoadingId(null);
      setOpenDropdownId(null);
    }
  };

  // `confirmed`: the caller already asked (e.g. once for a whole selection).
  const handleSuspend = async (clientId: number, confirmed = false) => {
    if (
      !confirmed &&
      !(await confirmAction("Suspend this client? They won't be able to book until you reactivate them."))
    )
      return;
    setActionLoadingId(clientId);
    try {
      await clientsApi.suspend(clientId);
      toast.success(APP_MESSAGES.toastClientSuspendedSuccessfully);
      await fetchClients(true);
    } catch (error: any) {
      toast.error(error.response?.data?.detail || APP_MESSAGES.toastFailedToSuspendClient);
    } finally {
      setActionLoadingId(null);
      setOpenDropdownId(null);
    }
  };

  const handleReactivate = async (clientId: number) => {
    const client = clients.find((c) => c.id === clientId);
    if (client) {
      const isDlExpired = client.dl_expiry ? new Date(client.dl_expiry) < new Date() : false;
      if (isDlExpired || !client.id_image_front || !client.dl_image_front) {
        toast.error(APP_MESSAGES.toastActionBlockedExpiredOrMissingComplianceDocumentsPle);
        return;
      }
    }
    setActionLoadingId(clientId);
    try {
      await clientsApi.reactivate(clientId);
      toast.success(APP_MESSAGES.toastClientReactivatedSuccessfully);
      await fetchClients(true);
    } catch (error: any) {
      toast.error(error.response?.data?.detail || APP_MESSAGES.toastFailedToReactivateClient);
    } finally {
      setActionLoadingId(null);
      setOpenDropdownId(null);
    }
  };

  const handleArchive = async (clientId: number, confirmed = false) => {
    if (
      !confirmed &&
      !(await confirmAction("Are you sure you want to archive this client? This will move them to the Vault."))
    )
      return;
    setActionLoadingId(clientId);
    try {
      await clientsApi.archive(clientId);
      toast.success(APP_MESSAGES.toastClientArchivedSuccessfully);
      await fetchClients(true);
    } catch (error: any) {
      toast.error(error.response?.data?.detail || APP_MESSAGES.toastFailedToArchiveClient);
    } finally {
      setActionLoadingId(null);
      setOpenDropdownId(null);
    }
  };

  return {
    clients,
    loading,
    view,
    setView,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    currentPage,
    setCurrentPage,
    pageSize,
    filteredClients,
    paginatedClients,
    totalPages,
    totalClients,
    activeClients,
    inactiveClients,
    suspendedClients,
    pendingClients,
    invitedClients,
    bookedClients,
    owingClients,
    licenceProblemClients: licenceIds.size,
    actionLoadingId,
    openDropdownId,
    setOpenDropdownId,
    handleVerify,
    handleSuspend,
    handleReactivate,
    handleArchive,
    fetchClients,
    refetch: () => fetchClients(true), // After an action: re-read quietly (no spinner, list and scroll stay).
  };
}
