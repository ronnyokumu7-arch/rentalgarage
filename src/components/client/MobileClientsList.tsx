// src/components/client/MobileClientsList.tsx
"use client";

import { useRouter } from "next/navigation";
import { useState, useRef, useEffect, useMemo } from "react";
import {
  ArrowCounterClockwise,
  SealCheck,
  Users,
  CircleNotch as Loader2,
  User as UserIcon,
  ChatCircle as MessageCircle,
  Archive,
  Buildings as Building2,
  Clock,
  Phone,
  Prohibit as Ban,
  Funnel as Filter,
} from "@phosphor-icons/react/ssr";
import { UserPlus } from "@phosphor-icons/react/ssr";
import { FloatingButton, FloatingDock } from "@/components/ui/FloatingDock";
import CardGrid, { RowAction } from "@/components/ui/CardGrid";
import { confirmAction } from "@/lib/utils/confirmAction";
import ReviewVerificationModal from "@/components/client/ReviewVerificationModal";
import MobilePageToolbar from "@/components/ui/MobilePageToolbar";
import ClientsBanner from "./mobile/ClientsBanner";
import ClientRow from "./mobile/ClientRow";
import { getWhatsAppNumber } from "./mobile/helpers";
import type { ClientListItem, ClientBookingState } from "./mobile/types";
import StatusBadge from "@/components/ui/StatusBadge";
import { clientStatusInfo } from "@/lib/clients/shownStatus";
import { useInvitedClientWindows } from "@/components/client/invite/useInvitedClientWindows";

export type ClientSegment = "individual" | "corporate";

interface MobileClientsListProps {
  search: string;
  setSearch: (v: string) => void;
  statusFilter: string | null;
  setStatusFilter: (v: string | null) => void;
  statusOptions: { label: string; value: string; count: number }[];
  activeTab: ClientSegment;
  handleTabChange: (tab: string) => void;
  loading: boolean;
  filteredClients: any[];
  pendingClients: number;
  handleVerify: (id: number) => void;
  handleSuspend: (id: number, confirmed?: boolean) => void;
  handleReactivate: (id: number) => void;
  handleArchive: (id: number, confirmed?: boolean) => void;
  refetch: () => void;
  onAddClient: () => void;
  /**
   * Map from client_id → booking state:
   *   - "booked"  → has booking, trip hasn't started yet
   *   - "on_trip" → trip is in progress right now
   *   - missing   → no booking
   */
  clientBookingStateMap?: Map<number, ClientBookingState>;
}

export default function MobileClientsList({
  search,
  setSearch,
  statusFilter,
  setStatusFilter,
  statusOptions,
  activeTab,
  handleTabChange,
  loading,
  filteredClients,
  pendingClients,
  handleVerify,
  handleSuspend,
  handleReactivate,
  handleArchive,
  refetch,
  onAddClient,
  clientBookingStateMap,
}: MobileClientsListProps) {
  const router = useRouter();

  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [reviewClientId, setReviewClientId] = useState<number | null>(null);

  const [selected, setSelected] = useState<any[]>([]);
  const isSelecting = selected.length > 0;
  const selectedIds = useMemo(() => new Set(selected.map((c) => c.id)), [selected]);

  const [searchFocused, setSearchFocused] = useState(false);

  // Invited rows (link sent, not filled in): share, new link or delete only.
  const invited = useInvitedClientWindows(refetch);

  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressFired = useRef(false);
  const longPressStartPos = useRef<{ x: number; y: number } | null>(null);

  // ─── Selection ────────────────────────────────────────────────────
  const clearSelection = () => {
    setSelected([]);
    longPressFired.current = false;
  };

  const toggleSelection = (client: any) => {
    setSelected((prev) => {
      const exists = prev.some((c) => c.id === client.id);
      if (exists) return prev.filter((c) => c.id !== client.id);
      return [...prev, client];
    });
  };

  const handleTouchStart = (client: any) => (e: React.TouchEvent) => {
    longPressFired.current = false;
    const touch = e.touches[0];
    if (!touch) return;
    longPressStartPos.current = { x: touch.clientX, y: touch.clientY };

    longPressTimer.current = setTimeout(() => {
      longPressFired.current = true;
      if (!isSelecting) setSelected([client]);
      else toggleSelection(client);
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate(15);
      }
    }, 450);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!longPressTimer.current || !longPressStartPos.current) return;
    const touch = e.touches[0];
    if (!touch) return;
    const dx = Math.abs(touch.clientX - longPressStartPos.current.x);
    const dy = Math.abs(touch.clientY - longPressStartPos.current.y);
    if (dx > 8 || dy > 8) {
      if (longPressTimer.current) {
        clearTimeout(longPressTimer.current);
        longPressTimer.current = null;
      }
    }
  };

  const handleTouchEnd = () => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  };

  useEffect(() => {
    if (!isSelecting) return;
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest("[data-selection-zone]")) return;
      clearSelection();
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [isSelecting]);

  // ─── Batch actions ───────────────────────────────────────────────
  const handleBatchVerify = () => {
    const targets = selected.filter((c) => !c.is_invited);
    if (targets.length === 0) return;
    targets.forEach((c) => handleVerify(c.id));
    clearSelection();
  };

  const handleBatchSuspend = async () => {
    const targets = selected.filter((c) => c.status === "active" && !c.is_invited);
    if (targets.length === 0) return;
    const n = targets.length;
    if (
      !(await confirmAction(`Suspend ${n} client${n === 1 ? "" : "s"}? They won't be able to book until reactivated.`))
    )
      return;
    targets.forEach((c) => handleSuspend(c.id, true));
    clearSelection();
  };

  const handleBatchArchive = async () => {
    // Invited rows can't be archived (delete them instead).
    const targets = selected.filter((c) => !c.is_invited);
    if (targets.length === 0) return;
    const n = targets.length;
    if (!(await confirmAction(`Archive ${n} client${n === 1 ? "" : "s"}? They move to the Vault.`))) return;
    targets.forEach((c) => handleArchive(c.id, true));
    clearSelection();
  };

  // ─── Row actions ─────────────────────────────────────────────────
  const getClientActions = (client: any): RowAction<any>[] =>
    client.is_invited
      ? invited.actionsFor(client)
      : ([
          {
            label: "View Full Profile",
            icon: UserIcon,
            onClick: () => router.push(`/dashboard/clients/${client.id}`),
          },
          {
            label: "Call Client",
            icon: Phone,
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
            icon: client.verification_status === "under_review" ? Clock : SealCheck,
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
            icon: ArrowCounterClockwise,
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
        ].filter((action) => !!action.label) as RowAction<any>[]);

  // Status filter: the statuses (pending and archived are listed separately), then two extra views.
  const filterOptions = [
    ...statusOptions.filter((opt) => opt.value !== "pending" && opt.value !== "inactive"),
    { label: "Archived", value: "inactive" },
  ];
  const placeholder = activeTab === "corporate" ? "Search corporate clients..." : "Search clients...";

  // ✅ Non-paginated list + sort:
  //    1. Suspended → always last
  //    2. Everyone else → alphabetical by full_name
  const displayClients: ClientListItem[] = useMemo(() => {
    const enriched = filteredClients.map((c) => ({
      ...c,
      booking_state: clientBookingStateMap?.get(c.id) ?? "none",
    }));

    return enriched.sort((a, b) => {
      // Suspended clients sink to the bottom
      const aSuspended = a.status === "suspended" ? 1 : 0;
      const bSuspended = b.status === "suspended" ? 1 : 0;
      if (aSuspended !== bSuspended) return aSuspended - bSuspended;

      // Then alphabetical by name
      const aName = (a.full_name ?? "").toLowerCase();
      const bName = (b.full_name ?? "").toLowerCase();
      return aName.localeCompare(bName);
    });
  }, [filteredClients, clientBookingStateMap]);

  const handleRowClick = (client: any) => {
    if (longPressFired.current) {
      longPressFired.current = false;
      return;
    }
    if (isSelecting) {
      toggleSelection(client);
      return;
    }
    const trigger = document.querySelector(`[data-card-actions="${client.id}"] button`) as HTMLButtonElement | null;
    trigger?.click();
  };

  return (
    <>
      <div className="md:hidden animate-in fade-in animate-duration-300 relative">
        <MobilePageToolbar
          sticky
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder={placeholder}
          onSearchFocus={() => setSearchFocused(true)}
          onSearchBlur={() => setTimeout(() => setSearchFocused(false), 150)}
          filters={[
            {
              id: "client-status",
              label: "Status",
              options: filterOptions,
              value: statusFilter || null,
              onChange: setStatusFilter,
              icon: Filter,
            },
          ]}
          selection={{
            count: selected.length,
            onClear: clearSelection,
            actions: [
              { label: "Verify clients", icon: SealCheck, onClick: handleBatchVerify },
              { label: "Suspend clients", icon: Ban, onClick: handleBatchSuspend },
              { label: "Archive clients", icon: Archive, onClick: handleBatchArchive },
            ],
          }}
        />

        <ClientsBanner
          loading={loading}
          pendingClients={pendingClients}
          filteredCount={filteredClients.length}
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
          hidden={searchFocused || isSelecting}
        />

        {/* Card List — no pagination */}
        <div className="pb-4">
          {loading ? (
            <div className="p-12 text-center text-[var(--color-ink-muted)] flex items-center justify-center gap-2">
              <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" /> Loading clients...
            </div>
          ) : displayClients.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-16 h-16 rounded-ui bg-[var(--color-surface-hover)] border border-[var(--color-surface-border)] flex items-center justify-center mx-auto mb-4">
                <Users size={24} className="text-[var(--color-ink-subtle)]" aria-hidden="true" />
              </div>
              <h3 className="text-base font-bold text-[var(--color-ink)] mb-2">No clients found</h3>
              <p className="text-sm text-[var(--color-ink-muted)] mb-4">Try adjusting your search query or filters.</p>
            </div>
          ) : (
            <div className="bg-[var(--color-surface)] first:rounded-t-ui last:rounded-b-ui">
              {displayClients.map((client, index) => (
                <ClientRow
                  key={client.id}
                  client={client}
                  index={index}
                  total={displayClients.length}
                  isSelected={selectedIds.has(client.id)}
                  isSelecting={isSelecting}
                  onTouchStart={handleTouchStart(client)}
                  onTouchMove={handleTouchMove}
                  onTouchEnd={handleTouchEnd}
                  onClick={() => handleRowClick(client)}
                />
              ))}
            </div>
          )}
        </div>

        {invited.windows}

        {/* Hidden CardGrid to render action sheets */}
        <div className="hidden">
          <CardGrid
            data={displayClients}
            getCardId={(client: any) => client.id}
            compact={true}
            onCardClick={() => {}}
            cardClassName="!p-0"
            containerClassName="!p-0"
            renderCardHeader={() => <div className="hidden" />}
            renderCardBody={() => null}
            rowActions={getClientActions}
            renderActionSheetBadge={(client: any) => {
              return <StatusBadge {...clientStatusInfo(client)} />;
            }}
          />
        </div>

        {/* FAB stack */}
        {!isSelecting && !searchFocused && (
          <FloatingDock hiddenFrom="lg">
            <FloatingButton
              variant="secondary"
              icon={activeTab === "individual" ? Building2 : UserIcon}
              label={activeTab === "individual" ? "Switch to Corporate" : "Switch to Individual"}
              onClick={() => handleTabChange(activeTab === "individual" ? "corporate" : "individual")}
            />
            <FloatingButton icon={UserPlus} label="Add Client" onClick={onAddClient} />
          </FloatingDock>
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
