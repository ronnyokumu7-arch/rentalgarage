import { useQuery } from "@tanstack/react-query";
import { bookingsApi } from "@/lib/api/bookings";
import { clientsApi } from "@/lib/api/clients";
import { vehiclesApi } from "@/lib/api/vehicles";

export const DASHBOARD_SHARED_PAGE_SIZE = 200;
export const DASHBOARD_VISIBLE_PAGE_SIZE = 50;

export type DashboardIdentity = {
  userId: number | undefined;
  tenantId: number | undefined;
};

export const dashboardQueryKeys = {
  bookings: ({ userId, tenantId }: DashboardIdentity) =>
    [
      "dashboard-data",
      userId ?? null,
      tenantId ?? null,
      "bookings",
      DASHBOARD_SHARED_PAGE_SIZE,
    ] as const,
  clients: ({ userId, tenantId }: DashboardIdentity) =>
    [
      "dashboard-data",
      userId ?? null,
      tenantId ?? null,
      "clients",
      DASHBOARD_SHARED_PAGE_SIZE,
    ] as const,
  vehicles: ({ userId, tenantId }: DashboardIdentity) =>
    [
      "dashboard-data",
      userId ?? null,
      tenantId ?? null,
      "vehicles",
      DASHBOARD_SHARED_PAGE_SIZE,
    ] as const,
  tasks: ({ userId, tenantId }: DashboardIdentity) =>
    ["dashboard-data", userId ?? null, tenantId ?? null, "tasks"] as const,
  invoices: ({ userId, tenantId }: DashboardIdentity) =>
    ["dashboard-data", userId ?? null, tenantId ?? null, "invoices"] as const,
  payments: ({ userId, tenantId }: DashboardIdentity) =>
    ["dashboard-data", userId ?? null, tenantId ?? null, "payments"] as const,
};

async function loadDashboardData<T>(
  resource: string,
  load: () => Promise<T>,
): Promise<T> {
  try {
    return await load();
  } catch (error) {
    console.error(`Failed to load dashboard ${resource}:`, error);
    throw error;
  }
}

// ✅ FIX: Removed staleTime: 0 and refetchInterval: 60_000.
// Now inherits global settings: staleTime: 60s, no forced polling.
export function useDashboardBookings(identity: DashboardIdentity) {
  return useQuery({
    queryKey: dashboardQueryKeys.bookings(identity),
    queryFn: () =>
      loadDashboardData("bookings", () =>
        bookingsApi.list({ page_size: DASHBOARD_SHARED_PAGE_SIZE }),
      ),
    enabled: identity.userId !== undefined && identity.tenantId !== undefined,
    retry: false,
  });
}

// ✅ FIX: Removed staleTime: 0.
export function useDashboardClients(identity: DashboardIdentity) {
  return useQuery({
    queryKey: dashboardQueryKeys.clients(identity),
    queryFn: () =>
      loadDashboardData("clients", () =>
        clientsApi.list({ page_size: DASHBOARD_SHARED_PAGE_SIZE }),
      ),
    enabled: identity.userId !== undefined && identity.tenantId !== undefined,
    retry: false,
  });
}

// ✅ FIX: Removed staleTime: 0.
export function useDashboardVehicles(identity: DashboardIdentity) {
  return useQuery({
    queryKey: dashboardQueryKeys.vehicles(identity),
    queryFn: () =>
      loadDashboardData("vehicles", () =>
        vehiclesApi.list({ page_size: DASHBOARD_SHARED_PAGE_SIZE }),
      ),
    enabled: identity.userId !== undefined && identity.tenantId !== undefined,
    retry: false,
  });
}

export function loadDashboardQuery<T>(
  resource: string,
  load: () => Promise<T>,
): Promise<T> {
  return loadDashboardData(resource, load);
}
