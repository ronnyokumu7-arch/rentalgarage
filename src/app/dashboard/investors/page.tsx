// src/app/dashboard/investors/page.tsx
"use client";

import { useMemo, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Users,
  User as UserIcon,
  Handshake,
} from "@phosphor-icons/react/ssr";
import InviteInvestorModal from "@/components/investor/InviteInvestorModal";
import PremiumTabSwitcher from "@/components/ui/PremiumTabSwitcher";
import MobileFloatingSegment from "@/components/ui/MobileFloatingSegment";
import { useInvestorsList } from "@/hooks/investor/useInvestorsList";
import { useSetPageHeader } from "@/context/page-header-context";
import DesktopInvestorsList from "@/components/investor/DesktopInvestorsList";
import MobileInvestorsList from "@/components/investor/MobileInvestorsList";
import type { User } from "@/lib/types";

type InvestorStatus = "active" | "pending";
const VALID_STATUSES = new Set<InvestorStatus>(["active", "pending"]);

type PartnerTab = "investors" | "brokers";

const TABS: { id: PartnerTab; label: string; icon: React.ElementType }[] = [
  { id: "investors", label: "Investors", icon: Users },
  { id: "brokers", label: "Brokers", icon: Handshake },
];

const VALID_TABS = new Set<PartnerTab>(["investors", "brokers"]);

const getInvestorStatus = (investor: User): InvestorStatus =>
  investor.is_onboarded ? "active" : "pending";

const PAGE_SIZE = 10;

export default function AgencyPartnersPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { investors, loading } = useInvestorsList();

  const [isModalOpen, setIsModalOpen] = useState(false);

  const tabFromUrl = searchParams.get("tab") as PartnerTab | null;
  const initialTab: PartnerTab = tabFromUrl && VALID_TABS.has(tabFromUrl) ? tabFromUrl : "investors";

  const initialSearch = searchParams.get("q") || "";
  const statusParam = searchParams.get("status") as InvestorStatus | null;
  const initialStatus = statusParam && VALID_STATUSES.has(statusParam) ? statusParam : null;

  const [activeTab, setActiveTab] = useState<PartnerTab>(initialTab);
  const [search, setSearch] = useState(initialSearch);
  const [statusFilter, setStatusFilter] = useState<string | null>(initialStatus);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    const t = searchParams.get("tab") as PartnerTab | null;
    if (t && VALID_TABS.has(t) && t !== activeTab) setActiveTab(t);

    const q = searchParams.get("q") || "";
    if (q !== search) setSearch(q);

    const s = searchParams.get("status") as InvestorStatus | null;
    const validS = s && VALID_STATUSES.has(s) ? s : null;
    if (validS !== statusFilter) setStatusFilter(validS);
  }, [searchParams, activeTab, search, statusFilter]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (activeTab !== "investors") params.set("tab", activeTab);
    if (activeTab === "investors") {
      if (search.trim()) params.set("q", search.trim());
      if (statusFilter) params.set("status", statusFilter);
    }

    const str = params.toString();
    const newUrl = `/dashboard/investors${str ? `?${str}` : ""}`;

    if (window.location.pathname + window.location.search !== newUrl) {
      router.replace(newUrl, { scroll: false });
    }
    setCurrentPage(1);
  }, [search, statusFilter, activeTab, router]);

  const handleTabChange = (tabId: string) => {
    if (!VALID_TABS.has(tabId as PartnerTab)) return;
    const next = tabId as PartnerTab;
    if (next === activeTab) return;
    setActiveTab(next);
  };

  useSetPageHeader(
    "Partners",
    "Manage host investors and broker relationships across your fleet network.",
  );

  const metrics = useMemo(() => {
    const total = investors.length;
    const active = investors.filter((i) => getInvestorStatus(i) === "active").length;
    const pending = total - active;
    return { total, active, pending };
  }, [investors]);

  const filteredInvestors = useMemo(() => {
    const q = search.trim().toLowerCase();
    return investors.filter((investor) => {
      const matchesSearch =
        !q ||
        investor.full_name.toLowerCase().includes(q) ||
        (investor.email ?? "").toLowerCase().includes(q) ||
        (investor.phone_number ?? "").toLowerCase().includes(q);

      const matchesStatus = !statusFilter || getInvestorStatus(investor) === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [investors, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredInvestors.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedInvestors = useMemo(
    () => filteredInvestors.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredInvestors, safePage]
  );

  const statusOptions = useMemo(() => {
    return [
      { label: "Active", value: "active", count: metrics.active },
      { label: "Pending", value: "pending", count: metrics.pending },
    ];
  }, [metrics]);

  const floatingToggleTarget: PartnerTab = activeTab === "investors" ? "brokers" : "investors";
  const FloatingTriggerIcon = activeTab === "investors" ? Handshake : Users;

  return (
    <div className="space-y-6">
      <div className="hidden sm:flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex">
              <Handshake size={28} weight="light" className="text-[var(--color-primary)]" aria-hidden="true" />
            </span>
            <h1 className="text-xl sm:text-2xl font-bold text-[var(--color-ink)] tracking-tight">Partners</h1>
          </div>
          <p className="text-sm sm:text-base leading-relaxed text-[var(--color-ink-muted)] mt-1">
            Manage your host investors and broker relationships across the fleet network.
          </p>
        </div>

        <div className="hidden md:block">
          <PremiumTabSwitcher tabs={TABS} activeTab={activeTab} onTabChange={handleTabChange} />
        </div>
      </div>

      {activeTab === "investors" && (
        <div className="animate-in fade-in duration-300">
          <DesktopInvestorsList
            loading={loading}
            search={search}
            setSearch={setSearch}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            statusOptions={statusOptions}
            paginatedInvestors={paginatedInvestors}
            currentPage={currentPage}
            setCurrentPage={setCurrentPage}
            totalPages={totalPages}
            pageSize={PAGE_SIZE}
            totalItems={filteredInvestors.length}
            metrics={metrics}
            onAddInvestor={() => setIsModalOpen(true)}
            getInvestorStatus={getInvestorStatus}
          />
          
          <MobileInvestorsList
            paginatedInvestors={paginatedInvestors}
            getInvestorStatus={getInvestorStatus}
            rowActions={(investor) => [
              {
                label: "View Profile",
                icon: UserIcon,
                onClick: () => router.push(`/dashboard/investors/${investor.id}`),
              },
            ]}
          />
        </div>
      )}

      {activeTab === "brokers" && (
        <div className="animate-in fade-in duration-300">
          <div className="bg-[var(--color-surface)] rounded-2xl border border-[var(--color-surface-border)] shadow-[var(--shadow-card)] overflow-hidden">
            <div className="p-12 text-center">
              <div className="w-16 h-16 rounded-2xl bg-[var(--color-surface-hover)] border border-[var(--color-surface-border)] flex items-center justify-center mx-auto mb-4">
                <Handshake size={24} className="text-[var(--color-ink-subtle)]" aria-hidden="true" />
              </div>
              <h3 className="text-base font-bold text-[var(--color-ink)] mb-2">Broker Partners</h3>
              <p className="text-sm text-[var(--color-ink-muted)] max-w-md mx-auto">
                Referral brokers and channel partners will be managed here. This section is under construction.
              </p>
            </div>
          </div>
        </div>
      )}

      <div data-fab-stack className="lg:hidden fixed right-4 bottom-[108px] z-[65] pointer-events-none transition-all duration-200">
        <div className="pointer-events-auto">
          <MobileFloatingSegment
            segments={TABS.map((t) => ({ id: t.id, label: t.label, icon: t.icon }))}
            active={activeTab}
            onChange={handleTabChange}
            toggleTarget={floatingToggleTarget}
            triggerIcon={FloatingTriggerIcon}
          />
        </div>
      </div>

      <InviteInvestorModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </div>
  );
}
