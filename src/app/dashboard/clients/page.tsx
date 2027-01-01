"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, useEffect, useMemo, useCallback } from "react";
import { Buildings as Building2, User as UserIcon, User as UserRound, Building } from "@phosphor-icons/react/ssr";
import PremiumTabSwitcher from "@/components/ui/PremiumTabSwitcher";
import MobileClientsList from "@/components/client/MobileClientsList";
import DesktopClientsList from "@/components/client/DesktopClientsList";
import AddClientModal from "@/components/client/AddClientModal";
import { useClientsList } from "@/hooks/clients/useClientsList"; // ✅ SINGLE HOOK
import { useSetPageHeader } from "@/context/page-header-context";
import { useLiveRefresh } from "@/hooks/useLiveRefresh";
import { bookingsApi } from "@/lib/api/bookings";
import type { Booking } from "@/lib/types";
import type { ClientBookingState } from "@/components/client/mobile/types";
import PageHeader from "@/components/ui/PageHeader";
import EmptyState from "@/components/ui/EmptyState";
import Button from "@/components/ui/Button";
import { useStatusFromUrl } from "@/hooks/useStatusFromUrl";
import { useIsPhone } from "@/hooks/useIsPhone";

type ClientSegment = "individual" | "corporate";

const TABS = [
  { id: "individual" as const, label: "Individual", icon: UserIcon },
  { id: "corporate" as const, label: "Corporate", icon: Building2 },
];

const VALID_TABS = new Set<ClientSegment>(["individual", "corporate"]);

export default function ClientsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const tabFromUrl = searchParams.get("tab") as ClientSegment | null;
  const initialTab: ClientSegment = tabFromUrl && VALID_TABS.has(tabFromUrl) ? tabFromUrl : "individual";
  const [activeTab, setActiveTab] = useState<ClientSegment>(initialTab);
  const [addClientOpen, setAddClientOpen] = useState(false);

  // ✅ Fetch active bookings so we can compute ring states
  const [activeBookings, setActiveBookings] = useState<Booking[]>([]);

  // Who is booked or on a trip (the avatar rings); kept current quietly.
  const loadActiveBookings = useCallback(() => {
    bookingsApi
      .list({ page: 1, page_size: 100 })
      .then((items) => setActiveBookings(items.filter((b) => b.status === "active" || b.status === "confirmed")))
      .catch(() => {});
  }, []);
  useEffect(() => loadActiveBookings(), [loadActiveBookings]);
  useLiveRefresh(loadActiveBookings, true, ["bookings"]);

  const clientBookingStateMap = useMemo(() => {
    const map = new Map<number, ClientBookingState>();
    const now = Date.now();
    activeBookings.forEach((b) => {
      if (!b.client_id) return;
      const start = new Date(b.start_date).getTime();
      const end = new Date(b.end_date).getTime();
      const state: ClientBookingState = now >= start && now <= end ? "on_trip" : "booked";
      if (map.get(b.client_id) === "on_trip") return;
      map.set(b.client_id, state);
    });
    return map;
  }, [activeBookings]);

  // Follow the address bar only when it changes (back/forward, links). Reacting
  // to activeTab too flipped a clicked tab back to the old one for a moment,
  // remounting and reloading both tabs.
  useEffect(() => {
    const t = searchParams.get("tab") as ClientSegment | null;
    if (t && VALID_TABS.has(t)) setActiveTab(t);
  }, [searchParams]);

  const handleTabChange = (tabId: string) => {
    if (!VALID_TABS.has(tabId as ClientSegment)) return;
    const next = tabId as ClientSegment;
    if (next === activeTab) return;
    setActiveTab(next);
    router.push(`/dashboard/clients?tab=${next}`, { scroll: false });
  };

  // ✅ SINGLE INSTANCE of the base hook (fixes the double-fetch / out-of-sync bug)
  const clients = useClientsList();
  // Build only the layout this screen shows (null = not known yet: both).
  const isPhone = useIsPhone();

  // Counts match the Status pills and the filter: an Active client whose
  // licence has expired counts as Inactive (lib/clients/shownStatus).
  const clientMetrics = useMemo(
    () => ({
      total: clients.totalClients,
      active: clients.activeClients,
      inactive: clients.inactiveClients,
      booked: clients.bookedClients,
    }),
    [clients.totalClients, clients.activeClients, clients.inactiveClients, clients.bookedClients]
  );

  const statusOptions = useMemo(
    () => [
      { label: "Active", value: "active", count: clients.activeClients },
      { label: "Pending", value: "pending", count: clients.pendingClients },
      // Link sent, not filled in yet (Add Client → Invite).
      { label: "Invited", value: "invited", count: clients.invitedClients },
      { label: "Suspended", value: "suspended", count: clients.suspendedClients },
      { label: "Inactive", value: "inactive", count: clients.inactiveClients },
      { label: "With Booking", value: "has_booking", count: clients.bookedClients },
      { label: "Owes money", value: "owes_money", count: clients.owingClients },
      // Needs Attention group (Dashboard "See all" opens it via ?status=).
      ...(clients.licenceProblemClients > 0 || clients.statusFilter === "licence_problem"
        ? [{ label: "Licence problem", value: "licence_problem", count: clients.licenceProblemClients }]
        : []),
    ],
    [
      clients.activeClients,
      clients.pendingClients,
      clients.invitedClients,
      clients.suspendedClients,
      clients.inactiveClients,
      clients.bookedClients,
      clients.owingClients,
      clients.licenceProblemClients,
      clients.statusFilter,
    ]
  );
  useStatusFromUrl(clients.setStatusFilter, ["licence_problem", "invited", "owes_money"]);

  const currentTabInfo = useMemo(() => {
    if (activeTab === "individual") {
      return {
        title: "Individual Clients",
        mobileTitle: "Clients",
        description: "Manage individual customer accounts, personal verification steps, and driver records.",
        icon: <UserRound size={28} weight="light" className="text-[var(--color-primary)]" aria-hidden="true" />,
      };
    }
    return {
      title: "Corporate Clients",
      mobileTitle: "Corporate",
      description: "Oversee commercial agency relationships, corporate profiles, and company contracts.",
      icon: <Building size={28} weight="light" className="text-[var(--color-primary)]" aria-hidden="true" />,
    };
  }, [activeTab]);

  useSetPageHeader(currentTabInfo.mobileTitle, currentTabInfo.description);

  return (
    <div className="space-y-6">
      <PageHeader
        className="hidden sm:block"
        title={currentTabInfo.title}
        subtitle={currentTabInfo.description}
        icon={currentTabInfo.icon}
        actionsFrom="md"
      >
        <PremiumTabSwitcher tabs={TABS} activeTab={activeTab} onTabChange={handleTabChange} />
      </PageHeader>

      {/* Corporate accounts aren't built yet: one placeholder on phone and desktop (never the individual list). */}
      {activeTab === "corporate" && (
        <div className="rounded-ui border border-surface-border bg-surface shadow-[var(--shadow-card)]">
          <EmptyState
            icon={Building2}
            title="Corporate clients are coming soon"
            description="Company accounts with verified documents, an admin who approves staff trips, and company billing."
            action={
              <Button variant="secondary" onClick={() => handleTabChange("individual")} className="sm:hidden">
                Back to individual clients
              </Button>
            }
          />
        </div>
      )}

      {activeTab === "individual" && (
        <>
          {isPhone !== false && (
            <MobileClientsList
              search={clients.search}
              setSearch={clients.setSearch}
              statusFilter={clients.statusFilter}
              setStatusFilter={clients.setStatusFilter}
              statusOptions={statusOptions}
              activeTab={activeTab}
              handleTabChange={handleTabChange}
              loading={clients.loading}
              filteredClients={clients.filteredClients} // ✅ Full list for mobile (no pagination)
              pendingClients={clients.pendingClients}
              handleVerify={clients.handleVerify}
              handleSuspend={clients.handleSuspend}
              handleReactivate={clients.handleReactivate}
              handleArchive={clients.handleArchive}
              refetch={clients.refetch}
              onAddClient={() => setAddClientOpen(true)}
              clientBookingStateMap={clientBookingStateMap}
            />
          )}

          {isPhone !== true && (
            <DesktopClientsList
              clientBookingStateMap={clientBookingStateMap}
              loading={clients.loading}
              search={clients.search}
              setSearch={clients.setSearch}
              statusFilter={clients.statusFilter}
              setStatusFilter={clients.setStatusFilter}
              statusOptions={statusOptions}
              filteredClients={clients.filteredClients}
              paginatedClients={clients.paginatedClients} // ✅ Sliced to 10 for desktop
              pendingClients={clients.pendingClients}
              clientMetrics={clientMetrics}
              currentPage={clients.currentPage}
              setCurrentPage={clients.setCurrentPage}
              totalPages={clients.totalPages}
              pageSize={clients.pageSize}
              handleVerify={clients.handleVerify}
              handleSuspend={clients.handleSuspend}
              handleReactivate={clients.handleReactivate}
              handleArchive={clients.handleArchive}
              refetch={clients.refetch}
              onAddClient={() => setAddClientOpen(true)}
            />
          )}
        </>
      )}

      <AddClientModal
        isOpen={addClientOpen}
        onClose={() => {
          setAddClientOpen(false);
          clients.refetch();
        }}
      />
    </div>
  );
}
