// src/components/agency-partners/list/PartnersCards.tsx
// Mobile list: search + one card per partner.
"use client";

import { useRouter } from "next/navigation";
import { CaretRight, Car, Funnel, Handshake, Phone } from "@phosphor-icons/react";
import CardGrid from "@/components/ui/CardGrid";
import EmptyState from "@/components/ui/EmptyState";
import Pagination from "@/components/ui/Pagination";
import MobilePageToolbar from "@/components/ui/MobilePageToolbar";
import InviteButton from "@/components/agency-partners/list/InviteButton";
import PartnerAvatar from "@/components/agency-partners/shared/PartnerAvatar";
import StatusBadge from "@/components/ui/StatusBadge";
import { statusOf, PARTNER_ACCOUNT_STATUS } from "@/lib/status";
import { PARTNERS_PAGE_SIZE, type usePartnerListView } from "@/hooks/agency-partners/usePartnerListView";
import { formatDay, partnerPath } from "@/lib/agency-partners/format";
import type { PartnerListItem } from "@/lib/agency-partners/types";
import PersonName from "@/components/ui/PersonName";

interface PartnersCardsProps {
  view: ReturnType<typeof usePartnerListView>;
  loading: boolean;
  onInvite: () => void;
}

function agreementLine(p: PartnerListItem): string {
  if (p.agreement_status === "active") return `Agreement since ${formatDay(p.agreement_starts_on)}`;
  if (p.agreement_status === "ended") return "Agreement ended";
  return "No agreement yet";
}

export default function PartnersCards({ view, loading, onInvite }: PartnersCardsProps) {
  const router = useRouter();
  const open = (p: PartnerListItem) => router.push(partnerPath(p.id));

  return (
    <div className="md:hidden space-y-3">
      <MobilePageToolbar
        search={view.search}
        onSearchChange={view.setSearch}
        searchPlaceholder="Search partners…"
        filters={[
          {
            id: "partner-account-status",
            label: "Account",
            options: view.statusOptions,
            value: view.status,
            onChange: view.setStatus,
            icon: Funnel,
          },
        ]}
        primaryAction={<InviteButton onClick={onInvite} fullWidth />}
      />
      {!loading && view.totalItems === 0 ? (
        <EmptyState
          icon={Handshake}
          compact
          title={view.filtering ? "No partners match" : "No partners yet"}
          description={
            view.filtering ? "Try a different search or filter." : "Invite car owners whose cars you rent out."
          }
        />
      ) : (
        <CardGrid
          data={view.pageItems}
          loading={loading}
          compact
          getCardId={(p) => p.id}
          onCardClick={open}
          renderCardHeader={({ item }) => (
            <div className="flex w-full items-center gap-3">
              <PartnerAvatar name={item.full_name} status={statusOf(PARTNER_ACCOUNT_STATUS, item.account_status)} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-ink-primary truncate">
                  <PersonName name={item.full_name} />
                </p>
                <p className="text-xs text-ink-muted truncate">{item.email}</p>
              </div>
              <CaretRight size={16} className="shrink-0 text-ink-subtle" aria-hidden="true" />
            </div>
          )}
          renderCardBody={({ item }) => (
            <div className="mt-3 space-y-2 border-t border-surface-border pt-3">
              <div className="flex items-center justify-between gap-2">
                <StatusBadge {...statusOf(PARTNER_ACCOUNT_STATUS, item.account_status)} />
                <span className="flex items-center gap-1 text-xs font-semibold text-ink-secondary">
                  <Car size={14} aria-hidden="true" />
                  {item.vehicle_count} {item.vehicle_count === 1 ? "car" : "cars"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
                <span className="truncate">{agreementLine(item)}</span>
                {item.phone_number && (
                  <span className="flex shrink-0 items-center gap-1">
                    <Phone size={12} aria-hidden="true" />
                    {item.phone_number}
                  </span>
                )}
              </div>
            </div>
          )}
        />
      )}
      {view.totalPages > 1 && (
        <Pagination
          viewMode="mobile"
          currentPage={view.currentPage}
          totalPages={view.totalPages}
          totalItems={view.totalItems}
          pageSize={PARTNERS_PAGE_SIZE}
          onPageChange={view.setPage}
        />
      )}
    </div>
  );
}
