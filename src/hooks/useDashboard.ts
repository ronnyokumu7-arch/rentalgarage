// src/hooks/useDashboard.ts
import { useMemo, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/context/auth-context";
import { tasksApi } from "@/lib/api/tasks";
import { invoicesApi } from "@/lib/api/invoices";
import { paymentsApi } from "@/lib/api/payments";
import {
  DASHBOARD_VISIBLE_PAGE_SIZE,
  dashboardQueryKeys,
  loadDashboardQuery,
  useDashboardBookings,
  useDashboardClients,
  useDashboardVehicles,
} from "@/hooks/dashboard/dashboardQueries";

export function useDashboard() {
  const { user } = useAuth();
  const identity = useMemo(
    () => ({
      userId: user?.id,
      tenantId: user?.tenant_id ?? undefined,
    }),
    [user?.id, user?.tenant_id]
  );

  const bookingsQuery = useDashboardBookings(identity);
  const clientsQuery = useDashboardClients(identity);
  const vehiclesQuery = useDashboardVehicles(identity);

  // ✅ FIX: Removed staleTime: 0. Inherits global 60s staleTime.
  const tasksQuery = useQuery({
    queryKey: dashboardQueryKeys.tasks(identity),
    queryFn: () => loadDashboardQuery("tasks", () => tasksApi.getMyTasks({ page_size: 50 })),
    enabled: identity.userId !== undefined && identity.tenantId !== undefined,
    retry: false,
  });

  // ✅ FIX: Removed staleTime: 0 AND refetchInterval: 60_000.
  // Data stays fresh for 60s (global default), no aggressive polling.
  const invoicesQuery = useQuery({
    queryKey: dashboardQueryKeys.invoices(identity),
    queryFn: () => loadDashboardQuery("invoices", () => invoicesApi.list()),
    enabled: identity.userId !== undefined && identity.tenantId !== undefined,
    retry: false,
  });

  // ✅ FIX: Removed staleTime: 0.
  const paymentsQuery = useQuery({
    queryKey: dashboardQueryKeys.payments(identity),
    queryFn: () => loadDashboardQuery("payments", () => paymentsApi.list()),
    enabled: identity.userId !== undefined && identity.tenantId !== undefined,
    retry: false,
  });

  const bookings = useMemo(
    () => (bookingsQuery.data ?? []).slice(0, DASHBOARD_VISIBLE_PAGE_SIZE),
    [bookingsQuery.data]
  );
  const clients = useMemo(() => (clientsQuery.data ?? []).slice(0, DASHBOARD_VISIBLE_PAGE_SIZE), [clientsQuery.data]);
  const vehicles = useMemo(
    () => (vehiclesQuery.data ?? []).slice(0, DASHBOARD_VISIBLE_PAGE_SIZE),
    [vehiclesQuery.data]
  );

  const tasks = tasksQuery.data ?? [];
  const invoices = useMemo(() => invoicesQuery.data ?? [], [invoicesQuery.data]);
  const payments = useMemo(() => paymentsQuery.data ?? [], [paymentsQuery.data]);

  // The page spinner is for the first load only. A query that failed retries
  // when the page mounts and counts as loading again; if that put the spinner
  // back, the page would unmount and remount for ever (a fetch loop that
  // floods the server). Once the first load is over, the page stays.
  const firstLoad = [bookingsQuery, clientsQuery, vehiclesQuery, tasksQuery, invoicesQuery, paymentsQuery].some(
    (query) => query.isLoading
  );
  const loadedOnce = useRef(false);
  if (!firstLoad) loadedOnce.current = true;
  const loading = firstLoad && !loadedOnce.current;

  const stats = useMemo(() => {
    const activeBookings = bookings.filter((b) => b.status === "active" || b.status === "confirmed").length;
    const completedBookings = bookings.filter((b) => b.status === "completed").length;
    const fleetSize = vehicles.filter((v) => !v.is_archived).length;
    const totalClients = clients.filter((c) => !c.is_archived).length;

    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const totalRevenue = payments
      .filter((p) => p.status === "completed")
      .reduce((sum, p) => sum + Number(p.amount || 0), 0);

    const mtdRevenue = payments
      .filter((p) => {
        if (p.status !== "completed") return false;
        const d = new Date(p.paid_at || p.created_at);
        return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
      })
      .reduce((sum, p) => sum + Number(p.amount || 0), 0);

    const pendingPayments = invoices
      .filter((inv) => ["sent", "overdue", "partially_paid"].includes(inv.status))
      .reduce((sum, inv) => sum + Number(inv.remaining_balance || 0), 0);

    return {
      activeBookings,
      completedBookings,
      fleetSize,
      totalClients,
      mtdRevenue,
      totalRevenue,
      pendingPayments,
    };
  }, [bookings, vehicles, clients, invoices, payments]);

  const alerts = useMemo(() => {
    const vehiclesDueService = vehicles.filter((v) => {
      if (!v.next_service_km) return false;
      const kmLeft = v.next_service_km - v.current_mileage;
      return kmLeft < 1000 && kmLeft >= 0;
    }).length;

    const dlsExpiring = clients.filter((c) => {
      if (!c.dl_expiry) return false;
      const days = Math.ceil((new Date(c.dl_expiry).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
      return days >= 0 && days < 30;
    }).length;

    const overdueReturns = bookings.filter((b) => b.status === "active" && new Date(b.end_date) < new Date()).length;

    return { vehiclesDueService, dlsExpiring, overdueReturns };
  }, [vehicles, clients, bookings]);

  const upcomingBookings = useMemo(() => {
    return bookings
      .filter((b) => b.status === "confirmed" || b.status === "active")
      .sort((a, b) => new Date(a.start_date).getTime() - new Date(b.start_date).getTime())
      .slice(0, 5);
  }, [bookings]);

  return {
    loading,
    stats,
    alerts,
    upcomingBookings,
    tasks,
    vehicles,
    bookings,
    clients,
    invoices,
    payments,
  };
}
