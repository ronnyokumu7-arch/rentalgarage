// src/app/dashboard/investors/[id]/page.tsx
"use client";

import { APP_MESSAGES, APP_MESSAGE_TEMPLATES } from "@/lib/app-messages";
import { useState, useEffect } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import {
  User as UserIcon,
  Phone,
  Envelope as Mail,
  Car,
  FileText,
  CircleNotch as Loader2,
  Archive,
  CheckCircle as CheckCircle2,
  CreditCard,
  Buildings as Building2,
  Shield,
  Wallet,
  TrendUp as TrendingUp,
  ArrowUpRight,
  SquaresFour as LayoutGrid,
  Minus,
  Copy,
  Download,
  PencilLine as PenLine,
  Trash,
  ArrowCounterClockwise as Restore,
} from "@phosphor-icons/react/ssr";
import toast from "@/lib/notifications";
import { getApiErrorMessage } from "@/lib/api-error";

import ProfileLayout, { ProfileField } from "@/components/profile/ProfileLayout";
import SectionCard from "@/components/ui/SectionCard";
import DataTable from "@/components/ui/DataTable";
import CardGrid from "@/components/ui/CardGrid";
import Modal from "@/components/ui/Modal";
import InvestorContractSignModal from "@/components/investor/InvestorContractSignModal";

import { usersApi } from "@/lib/api/users";
import { vehiclesApi } from "@/lib/api/vehicles";
import { investorContractsApi } from "@/lib/api/investorContracts";
import { investorLedgerApi } from "@/lib/api/investorLedger";
import type {
  User,
  Vehicle,
  InvestorContract,
  InvestorEarning,
  InvestorLedgerSummary,
} from "@/lib/types";

const TABS = [
  { id: "overview", label: "Overview", icon: LayoutGrid },
  { id: "vehicles", label: "Vehicles", icon: Car },
  { id: "contracts", label: "Contracts", icon: FileText },
  { id: "earnings", label: "Earnings", icon: Wallet },
];

const VALID_TABS = new Set(["overview", "vehicles", "contracts", "earnings"]);

const fmtMoney = (n: number) =>
  new Intl.NumberFormat("en-KE", { style: "currency", currency: "KES", maximumFractionDigits: 0 }).format(n);

export default function InvestorDetailPage() {
  const router = useRouter();
  const { id } = useParams();
  const searchParams = useSearchParams();
  const investorId = Number(id);

  const tabFromUrl = searchParams.get("tab") || "overview";
  const activeTab = VALID_TABS.has(tabFromUrl) ? tabFromUrl : "overview";

  const [investor, setInvestor] = useState<User | null>(null);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [contracts, setContracts] = useState<InvestorContract[]>([]);
  const [ledgerEntries, setLedgerEntries] = useState<InvestorEarning[]>([]);
  const [ledgerSummary, setLedgerSummary] = useState<InvestorLedgerSummary | null>(null);
  const [contractsLoadError, setContractsLoadError] = useState(false);
  const [contractToSign, setContractToSign] = useState<InvestorContract | null>(null);
  const [downloadingContractId, setDownloadingContractId] = useState<number | null>(null);
  const [contractToDelete, setContractToDelete] = useState<InvestorContract | null>(null);
  const [contractActionId, setContractActionId] = useState<number | null>(null);
  const [editingDurationId, setEditingDurationId] = useState<number | null>(null);
  const [durationDraft, setDurationDraft] = useState("");
  const [showArchivedContracts, setShowArchivedContracts] = useState(false);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [ledgerActionLoading, setLedgerActionLoading] = useState(false);
  const [transactionAmount, setTransactionAmount] = useState("");
  const [transactionDescription, setTransactionDescription] = useState("");
  const [transactionVehicleId, setTransactionVehicleId] = useState("");
  const [notFound, setNotFound] = useState(false);

  const handleTabChange = (tabId: string) => {
    router.push(`/dashboard/investors/${investorId}?tab=${tabId}`, { scroll: false });
  };

  useEffect(() => {
    async function fetchData() {
      if (!investorId) return;
      setLoading(true);
      try {
        const userData = await usersApi.get(investorId);
        if (userData.role !== "investor") {
          setNotFound(true);
          return;
        }
        setInvestor(userData);

        const allVehicles = await vehiclesApi.list();
        const ownedVehicles = allVehicles.filter((v: Vehicle) => v.owner_id === investorId);
        setVehicles(ownedVehicles);

        try {
          const allContracts = await investorContractsApi.list();
          const vehicleIds = new Set(ownedVehicles.map((v) => v.id));
          setContracts(allContracts.filter((c) => vehicleIds.has(c.vehicle_id)));
          setContractsLoadError(false);
        } catch {
          setContractsLoadError(true);
          toast.error("Failed to load investor contracts.");
        }

        const ledger = await investorLedgerApi.get({ investor_id: investorId, page_size: 200 });
        setLedgerEntries(ledger.entries);
        setLedgerSummary(ledger.summary);
      } catch (error: any) {
        if (error?.response?.status === 404) setNotFound(true);
        else toast.error(APP_MESSAGES.toastFailedToLoadInvestorDetails);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [investorId]);

  const refreshContracts = async (includeArchived = showArchivedContracts) => {
    try {
      const allContracts = await investorContractsApi.list({ include_archived: includeArchived });
      const vehicleIds = new Set(vehicles.map((vehicle) => vehicle.id));
      setContracts(allContracts.filter((contract) => vehicleIds.has(contract.vehicle_id)));
      setContractsLoadError(false);
    } catch {
      setContractsLoadError(true);
      toast.error("Failed to refresh investor contracts.");
    }
  };

  const handleDurationUpdate = async (contract: InvestorContract) => {
    const durationMonths = Number(durationDraft);
    if (!Number.isInteger(durationMonths) || durationMonths < 1 || durationMonths > 36) {
      toast.error("Choose a duration between 1 and 36 months.");
      return;
    }

    setContractActionId(contract.id);
    try {
      await investorContractsApi.updateDuration(contract.id, durationMonths);
      setEditingDurationId(null);
      toast.success("Contract duration updated.");
      await refreshContracts();
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "Unable to update contract duration."));
    } finally {
      setContractActionId(null);
    }
  };

  const handleContractArchive = async (contract: InvestorContract, restore: boolean) => {
    setContractActionId(contract.id);
    try {
      if (restore) await investorContractsApi.restore(contract.id);
      else await investorContractsApi.archive(contract.id);
      toast.success(restore ? "Contract restored." : "Contract archived.");
      await refreshContracts();
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "Unable to update contract archive status."));
    } finally {
      setContractActionId(null);
    }
  };

  const handleContractDelete = async () => {
    if (!contractToDelete) return;
    setContractActionId(contractToDelete.id);
    try {
      await investorContractsApi.delete(contractToDelete.id);
      setContractToDelete(null);
      toast.success("Unsigned contract permanently deleted.");
      await refreshContracts();
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "Unable to delete this contract."));
    } finally {
      setContractActionId(null);
    }
  };

  const handleContractDownload = async (contract: InvestorContract) => {
    setDownloadingContractId(contract.id);
    try {
      const response = await investorContractsApi.downloadPdf(contract.id);
      const url = window.URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = `Contract_${contract.contract_number}.pdf`;
      link.click();
      window.setTimeout(() => window.URL.revokeObjectURL(url), 1000);
    } catch (error: any) {
      let message = "Failed to download the contract PDF.";
      const blob = error?.response?.data;
      if (blob instanceof Blob) {
        try {
          const parsed = JSON.parse(await blob.text());
          message = parsed?.message || parsed?.detail?.message || parsed?.detail || message;
        } catch {
          // Keep the default message when the response is not JSON.
        }
      }
      toast.error(message);
    } finally {
      setDownloadingContractId(null);
    }
  };

  const handleCopySigningLink = async (contract: InvestorContract) => {
    if (!contract.share_token) return;
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/public/contract/${contract.share_token}`,
      );
      toast.success("Investor signing link copied.");
    } catch {
      toast.error("Could not copy the investor signing link.");
    }
  };

  const handleStatusAction = async () => {
    if (!investor) return;
    const isSuspending = !investor.is_suspended;
    if (isSuspending && !confirm("Are you sure you want to suspend this investor?")) return;

    setActionLoading(true);
    try {
      if (isSuspending) await usersApi.suspend(investorId, "Suspended via investor profile");
      else await usersApi.reactivate(investorId);
      
      const updated = await usersApi.get(investorId);
      setInvestor(updated);
      toast.success(APP_MESSAGE_TEMPLATES.investorStatusChanged(isSuspending));
    } catch {
      toast.error(APP_MESSAGES.toastActionFailed);
    } finally {
      setActionLoading(false);
    }
  };

  const statusKind = investor?.is_suspended ? "suspended" : investor?.is_onboarded ? "active" : "pending";
  const statusLabel = statusKind === "suspended" ? "Suspended" : statusKind === "active" ? "Active" : "Pending";

  const activeVehicles = vehicles.filter((v) => v.status === "rented").length;
  const activeContracts = contracts.filter((c) => c.status === "signed").length;
  
  const estimatedEarnings = ledgerSummary?.total_earnings ?? 0;
  const thisMonthEarnings = ledgerSummary?.this_month ?? 0;

  const handleLedgerTransaction = async (type: "deduction" | "payout") => {
    const amount = Number(transactionAmount);
    if (!Number.isFinite(amount) || amount <= 0 || !transactionDescription.trim()) {
      toast.error("Enter a positive amount and description.");
      return;
    }

    setLedgerActionLoading(true);
    try {
      const payload = {
        amount,
        description: transactionDescription.trim(),
        vehicle_id: transactionVehicleId ? Number(transactionVehicleId) : null,
      };
      if (type === "deduction") {
        await investorLedgerApi.recordDeduction(investorId, payload);
      } else {
        await investorLedgerApi.recordPayout(investorId, payload);
      }
      const ledger = await investorLedgerApi.get({ investor_id: investorId, page_size: 200 });
      setLedgerEntries(ledger.entries);
      setLedgerSummary(ledger.summary);
      setTransactionAmount("");
      setTransactionDescription("");
      setTransactionVehicleId("");
      toast.success(type === "payout" ? "Payout recorded." : "Deduction recorded.");
    } catch (error: any) {
      toast.error(error?.response?.data?.message || error?.response?.data?.detail || "Unable to record transaction.");
    } finally {
      setLedgerActionLoading(false);
    }
  };

  return (
    <ProfileLayout
      title={investor?.full_name || "Investor"}
      subtitle={`Host Investor · Joined ${investor ? new Date(investor.created_at).toLocaleDateString("en-GB", { month: "short", year: "numeric" }) : ""}`}
      initials={
        investor?.full_name
          ? investor.full_name.trim().split(/\s+/).length === 1
            ? investor.full_name.trim().substring(0, 2).toUpperCase()
            : `${investor.full_name.trim().split(/\s+/)[0][0]}${investor.full_name.trim().split(/\s+/).slice(-1)[0][0]}`.toUpperCase()
          : "IN"
      }
      status={statusKind as "active" | "pending" | "suspended"}
      statusLabel={statusLabel}
      backHref="/dashboard/investors"
      backLabel="Investors"
      tabs={TABS}
      activeTab={activeTab}
      onTabChange={handleTabChange}
      loading={loading}
      notFound={notFound || (!loading && !investor)}
      actionNode={
        investor && (
          <button
            onClick={handleStatusAction}
            disabled={actionLoading}
            className={`flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all disabled:opacity-50 ${
              statusKind === "suspended"
                ? "bg-emerald-500 hover:bg-emerald-600 text-white shadow-md shadow-emerald-500/20"
                : "bg-[var(--color-surface)] text-rose-600 border border-rose-200 hover:bg-rose-50 dark:border-rose-900/50 dark:hover:bg-rose-900/20"
            }`}
          >
            {actionLoading ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : statusKind === "suspended" ? <CheckCircle2 size={16} aria-hidden="true" /> : <Archive size={16} aria-hidden="true" />}
            {statusKind === "suspended" ? "Reactivate" : "Suspend"}
          </button>
        )
      }
    >
      {investor && (
        <>
          {activeTab === "overview" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 xl:col-span-8 space-y-6">
                <SectionCard title="Identity & Contact" icon={UserIcon}>
                  <div className="flex flex-col">
                    <ProfileField label="Full Name" value={investor.full_name} icon={UserIcon} />
                    <ProfileField label="Email Address" value={investor.email} icon={Mail} />
                    <ProfileField label="Phone Number" value={investor.phone_number} icon={Phone} isMono />
                    <ProfileField label="Account Role" value="Host Investor" icon={Shield} />
                  </div>
                </SectionCard>

                <SectionCard title="Payout Details" icon={CreditCard}>
                  <div className="flex flex-col">
                    <ProfileField label="M-Pesa Number" value={investor.mpesa_phone} icon={Phone} isMono />
                    <ProfileField label="Bank Name" value={investor.bank_name} icon={Building2} />
                    <ProfileField label="Account Number" value={investor.bank_account_number} icon={CreditCard} isMono />
                    <ProfileField label="Account Name" value={investor.bank_account_name} icon={UserIcon} />
                  </div>
                </SectionCard>
              </div>

              <div className="lg:col-span-5 xl:col-span-4 space-y-6">
                {/* Money Counter */}
                <div className="rounded-2xl border border-[var(--color-surface-border)] bg-gradient-to-br from-[var(--color-primary)]/10 via-[var(--color-surface)] to-[var(--color-surface)] shadow-[var(--shadow-card)] overflow-hidden">
                  <div className="px-6 py-4 border-b border-[var(--color-surface-border)] flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-[var(--color-primary)]/15 text-[var(--color-primary)] flex items-center justify-center">
                        <Wallet size={16} aria-hidden="true" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-[var(--color-ink)]">Earnings</p>
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-ink-muted)]">Recorded earnings</p>
                      </div>
                    </div>
                    <TrendingUp size={16} className="text-emerald-500" aria-hidden="true" />
                  </div>
                  <div className="p-6 space-y-4">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-ink-subtle)] mb-1">Estimated Lifetime</p>
                      <p className="text-3xl font-black text-[var(--color-ink)] tracking-tight tabular-nums">{fmtMoney(estimatedEarnings)}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-3 rounded-xl bg-[var(--color-surface-hover)]/60 border border-[var(--color-surface-border)]/60">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-ink-muted)] mb-1">This Month</p>
                        <p className="text-sm font-extrabold text-[var(--color-ink)] tabular-nums">{fmtMoney(thisMonthEarnings)}</p>
                      </div>
                      <div className="p-3 rounded-xl bg-[var(--color-surface-hover)]/60 border border-[var(--color-surface-border)]/60">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-ink-muted)] mb-1">Contracts</p>
                        <p className="text-sm font-extrabold text-[var(--color-ink)] tabular-nums">{activeContracts}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleTabChange("contracts")}
                      className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-[var(--color-primary)] bg-[var(--color-primary)]/5 hover:bg-[var(--color-primary)]/10 border border-[var(--color-primary)]/20 transition-all"
                    >
                      View Contracts <ArrowUpRight size={14} aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Portfolio Snapshot */}
                <SectionCard title="Portfolio" icon={Car}>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 rounded-xl border border-[var(--color-surface-border)] bg-[var(--color-surface)]">
                      <span className="text-sm font-medium text-[var(--color-ink)]">Total Vehicles</span>
                      <span className="text-lg font-bold tabular-nums px-2.5 py-0.5 rounded-lg text-[var(--color-primary)] bg-[var(--color-primary)]/10">{vehicles.length}</span>
                    </div>
                    <div className="flex items-center justify-between p-3 rounded-xl border border-[var(--color-surface-border)] bg-[var(--color-surface)]">
                      <span className="text-sm font-medium text-[var(--color-ink)]">Rented Out</span>
                      <span className="text-lg font-bold tabular-nums px-2.5 py-0.5 rounded-lg text-blue-500 bg-blue-500/10">{activeVehicles}</span>
                    </div>
                    <div className="flex items-center justify-between p-3 rounded-xl border border-[var(--color-surface-border)] bg-[var(--color-surface)]">
                      <span className="text-sm font-medium text-[var(--color-ink)]">Active Contracts</span>
                      <span className="text-lg font-bold tabular-nums px-2.5 py-0.5 rounded-lg text-emerald-500 bg-emerald-500/10">{activeContracts}</span>
                    </div>
                  </div>
                </SectionCard>
              </div>
            </div>
          )}

          {activeTab === "vehicles" && (
            <div className="bg-[var(--color-surface)] rounded-2xl border border-[var(--color-surface-border)] shadow-[var(--shadow-card)] overflow-hidden">
              {vehicles.length === 0 ? (
                <div className="p-12 text-center">
                  <Car size={48} className="mx-auto text-[var(--color-ink-subtle)] mb-4" aria-hidden="true" />
                  <h3 className="text-base font-bold text-[var(--color-ink)] mb-2">No Vehicles Yet</h3>
                  <p className="text-sm text-[var(--color-ink-muted)]">This investor hasn't added any vehicles to the platform.</p>
                </div>
              ) : (
                <>
                  <div className="block md:hidden p-4">
                    <CardGrid
                      data={vehicles}
                      getCardId={(v) => v.id}
                      renderCardHeader={({ item }) => (
                        <div
                          className="flex items-center gap-3 cursor-pointer"
                          onClick={() => router.push(`/dashboard/fleet/${item.id}`)}
                        >
                          <div className="w-10 h-10 rounded-xl bg-[var(--color-primary)]/10 flex items-center justify-center text-[var(--color-primary)]">
                            <Car size={20} aria-hidden="true" />
                          </div>
                          <div>
                            <p className="text-sm font-bold text-[var(--color-ink)]">{item.make} {item.model}</p>
                            <p className="text-xs font-mono text-[var(--color-ink-muted)]">{item.plate_number}</p>
                          </div>
                        </div>
                      )}
                      renderCardBody={({ item }) => (
                        <div
                          className="mt-3 pt-3 border-t border-[var(--color-surface-border)] flex items-center justify-between cursor-pointer"
                          onClick={() => router.push(`/dashboard/fleet/${item.id}`)}
                        >
                          <span className="text-xs text-[var(--color-ink-muted)]">Status</span>
                          <span className="text-xs font-bold uppercase text-[var(--color-primary)]">{item.status}</span>
                        </div>
                      )}
                    />
                  </div>
                  <div className="hidden md:block">
                    <DataTable
                      data={vehicles}
                      columns={[
                        { header: "Vehicle", accessorKey: "make", cell: ({ row }) => (
                          <div className="flex items-center gap-3">
                            <Car size={16} className="text-[var(--color-ink-subtle)]" aria-hidden="true" />
                            <span className="font-semibold text-[var(--color-ink)]">{row.original.make} {row.original.model}</span>
                          </div>
                        )},
                        { header: "Plate", accessorKey: "plate_number", cell: ({ row }) => <span className="font-mono text-[var(--color-ink)]">{row.original.plate_number}</span> },
                        { header: "Status", accessorKey: "status", cell: ({ row }) => <span className="text-xs font-bold uppercase text-[var(--color-primary)]">{row.original.status}</span> }
                      ]}
                      onRowClick={(v) => router.push(`/dashboard/fleet/${v.id}`)}
                      viewMode="desktop"
                    />
                  </div>
                </>
              )}
            </div>
          )}

          {activeTab === "contracts" && (
            <div className="space-y-4">
              <div className="flex flex-col gap-2 rounded-xl border border-[var(--color-surface-border)] bg-[var(--color-surface)] p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-sm font-bold text-[var(--color-ink)]">Investor lease agreements</h2>
                  <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
                    Monthly duration can be changed before either party signs. Signed records should be archived, not deleted.
                  </p>
                </div>
                <label className="flex items-center gap-2 text-xs font-semibold text-[var(--color-ink-muted)]">
                  <input
                    type="checkbox"
                    checked={showArchivedContracts}
                    onChange={(event) => {
                      const includeArchived = event.target.checked;
                      setShowArchivedContracts(includeArchived);
                      void refreshContracts(includeArchived);
                    }}
                    className="h-4 w-4 rounded border-[var(--color-surface-border)] text-[var(--color-primary)]"
                  />
                  Include archived
                </label>
              </div>

              {contractsLoadError ? (
                <div className="rounded-2xl border border-rose-200 bg-[var(--color-surface)] p-8 text-center">
                  <h2 className="text-base font-bold text-[var(--color-ink)]">Contracts could not be loaded</h2>
                  <p className="mt-1 text-sm text-[var(--color-ink-muted)]">Try again to view signing status and contract actions.</p>
                  <button
                    type="button"
                    onClick={() => void refreshContracts()}
                    className="mt-4 rounded-xl bg-[var(--color-primary)] px-4 py-2 text-sm font-bold text-white"
                  >
                    Retry
                  </button>
                </div>
              ) : contracts.length === 0 ? (
                <div className="rounded-2xl border border-[var(--color-surface-border)] bg-[var(--color-surface)] p-8 text-center shadow-[var(--shadow-card)] sm:p-12">
                  <FileText size={40} className="mx-auto text-[var(--color-ink-subtle)]" aria-hidden="true" />
                  <h2 className="mt-3 text-base font-bold text-[var(--color-ink)]">
                    {showArchivedContracts ? "No Contracts Found" : "No Active Contracts"}
                  </h2>
                  <p className="mx-auto mt-2 max-w-lg text-sm text-[var(--color-ink-muted)]">
                    {showArchivedContracts
                      ? "There are no contracts for this investor."
                      : "Contracts are generated from a vehicle's lease setup. Open this investor's vehicle to create an agreement; it will appear here for both parties to sign."}
                  </p>
                  {!showArchivedContracts && vehicles.length > 0 && (
                    <button
                      type="button"
                      onClick={() => handleTabChange("vehicles")}
                      className="mt-4 rounded-xl bg-[var(--color-primary)] px-4 py-2.5 text-sm font-bold text-white"
                    >
                      View investor vehicles
                    </button>
                  )}
                </div>
              ) : (
                contracts.map((contract) => {
                  const vehicle = vehicles.find((item) => item.id === contract.vehicle_id);
                  const fullySigned = contract.signed_by_agency && contract.signed_by_investor;
                  const hasAnySignature =
                    fullySigned ||
                    contract.signed_by_agency ||
                    contract.signed_by_investor ||
                    Boolean(contract.agency_signed_at) ||
                    Boolean(contract.investor_signed_at) ||
                    Boolean(contract.agency_signature_path) ||
                    Boolean(contract.investor_signature_path) ||
                    contract.status === "signed";
                  const isArchived = Boolean(contract.archived_at);
                  return (
                    <article
                      key={contract.id}
                      className="rounded-2xl border border-[var(--color-surface-border)] bg-[var(--color-surface)] p-4 shadow-[var(--shadow-card)] sm:p-5"
                    >
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="font-mono text-sm font-bold text-[var(--color-ink)]">
                              Contract #{contract.contract_number}
                            </h2>
                            <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${
                              isArchived
                                ? "bg-slate-500/10 text-slate-600 dark:text-slate-300"
                                : fullySigned
                                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                            }`}>
                              {isArchived ? "Archived" : fullySigned ? "Signed by both" : "Signature pending"}
                            </span>
                          </div>
                          <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
                            {vehicle ? `${vehicle.plate_number} · ${vehicle.make} ${vehicle.model}` : `Vehicle #${contract.vehicle_id}`}
                            {" · "}
                            {contract.lease_rate_type === "monthly"
                              ? `${contract.duration_months ?? "—"} month agreement · ${new Date(contract.start_date).toLocaleDateString("en-KE")} – ${new Date(contract.end_date).toLocaleDateString("en-KE")}`
                              : "Daily agreement"}
                          </p>
                          <p className="mt-1 text-sm font-semibold text-[var(--color-ink)]">
                            KES {Number(contract.lease_rate).toLocaleString()} / {contract.lease_rate_type}
                          </p>
                          {isArchived && contract.archived_at && (
                            <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
                              Archived on {new Date(contract.archived_at).toLocaleDateString("en-KE")}
                            </p>
                          )}
                          {editingDurationId === contract.id && (
                            <div className="mt-3 flex flex-wrap items-end gap-2">
                              <label className="text-xs font-semibold text-[var(--color-ink-muted)]">
                                New duration (months)
                                <input
                                  type="number"
                                  min={1}
                                  max={36}
                                  step={1}
                                  value={durationDraft}
                                  onChange={(event) => setDurationDraft(event.target.value)}
                                  className="mt-1 block w-36 rounded-lg border border-[var(--color-surface-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-ink)]"
                                />
                              </label>
                              <button
                                type="button"
                                onClick={() => handleDurationUpdate(contract)}
                                disabled={contractActionId === contract.id}
                                className="rounded-lg bg-[var(--color-primary)] px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
                              >
                                {contractActionId === contract.id ? "Saving..." : "Save duration"}
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingDurationId(null)}
                                className="rounded-lg border border-[var(--color-surface-border)] px-3 py-2 text-xs font-bold text-[var(--color-ink)]"
                              >
                                Cancel
                              </button>
                            </div>
                          )}
                          <div className="mt-3 flex flex-wrap gap-3 text-xs">
                            <span className={contract.signed_by_agency ? "text-emerald-600 dark:text-emerald-400" : "text-[var(--color-ink-muted)]"}>
                              Agency: {contract.signed_by_agency ? "Signed" : "Awaiting signature"}
                            </span>
                            <span className={contract.signed_by_investor ? "text-emerald-600 dark:text-emerald-400" : "text-[var(--color-ink-muted)]"}>
                              Investor: {contract.signed_by_investor ? "Signed" : "Awaiting signature"}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2 sm:justify-end">
                          {!isArchived && contract.lease_rate_type === "monthly" && !hasAnySignature && (
                            <button
                              type="button"
                              onClick={() => {
                                setDurationDraft(String(contract.duration_months ?? 1));
                                setEditingDurationId(contract.id);
                              }}
                              className="inline-flex items-center gap-2 rounded-xl border border-[var(--color-surface-border)] px-3 py-2 text-xs font-bold text-[var(--color-ink)]"
                            >
                              <PenLine size={14} aria-hidden="true" /> Edit duration
                            </button>
                          )}
                          {!isArchived && !contract.signed_by_agency && (
                            <button
                              type="button"
                              onClick={() => setContractToSign(contract)}
                              className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-3 py-2 text-xs font-bold text-white"
                            >
                              <PenLine size={14} aria-hidden="true" /> Sign as agency
                            </button>
                          )}
                          {!isArchived && !contract.signed_by_investor && contract.share_token && (
                            <button
                              type="button"
                              onClick={() => handleCopySigningLink(contract)}
                              className="inline-flex items-center gap-2 rounded-xl border border-[var(--color-surface-border)] px-3 py-2 text-xs font-bold text-[var(--color-ink)]"
                            >
                              <Copy size={14} aria-hidden="true" /> Copy investor link
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleContractDownload(contract)}
                            disabled={downloadingContractId === contract.id}
                            className="inline-flex items-center gap-2 rounded-xl border border-[var(--color-surface-border)] px-3 py-2 text-xs font-bold text-[var(--color-ink)] disabled:opacity-50"
                          >
                            {downloadingContractId === contract.id
                              ? <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                              : <Download size={14} aria-hidden="true" />}
                            Download PDF
                          </button>
                          {isArchived ? (
                            <button
                              type="button"
                              onClick={() => handleContractArchive(contract, true)}
                              disabled={contractActionId === contract.id}
                              className="inline-flex items-center gap-2 rounded-xl border border-[var(--color-surface-border)] px-3 py-2 text-xs font-bold text-[var(--color-ink)] disabled:opacity-50"
                            >
                              <Restore size={14} aria-hidden="true" /> Restore
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleContractArchive(contract, false)}
                              disabled={contractActionId === contract.id}
                              className="inline-flex items-center gap-2 rounded-xl border border-[var(--color-surface-border)] px-3 py-2 text-xs font-bold text-[var(--color-ink)] disabled:opacity-50"
                            >
                              <Archive size={14} aria-hidden="true" /> Archive
                            </button>
                          )}
                          {!hasAnySignature && (
                            <button
                              type="button"
                              onClick={() => setContractToDelete(contract)}
                              disabled={contractActionId === contract.id}
                              className="inline-flex items-center gap-2 rounded-xl border border-rose-200 px-3 py-2 text-xs font-bold text-rose-600 disabled:opacity-50"
                            >
                              <Trash size={14} aria-hidden="true" /> Delete unsigned
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          )}

          {activeTab === "earnings" && (
            <div className="space-y-6">
              <form
                onSubmit={(event) => event.preventDefault()}
                className="rounded-2xl border border-[var(--color-surface-border)] bg-[var(--color-surface)] p-5 space-y-4"
              >
                <div>
                  <h2 className="text-base font-bold text-[var(--color-ink)]">Record a transaction</h2>
                  <p className="text-xs text-[var(--color-ink-muted)] mt-1">
                    Record payouts after they have been sent. This does not initiate a transfer.
                  </p>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <label className="text-xs font-semibold text-[var(--color-ink-muted)]">
                    Amount (KES)
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      required
                      value={transactionAmount}
                      onChange={(event) => setTransactionAmount(event.target.value)}
                      className="mt-1 w-full rounded-xl border border-[var(--color-surface-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-ink)]"
                    />
                  </label>
                  <label className="text-xs font-semibold text-[var(--color-ink-muted)]">
                    Vehicle (optional)
                    <select
                      value={transactionVehicleId}
                      onChange={(event) => setTransactionVehicleId(event.target.value)}
                      className="mt-1 w-full rounded-xl border border-[var(--color-surface-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-ink)]"
                    >
                      <option value="">All vehicles</option>
                      {vehicles.map((vehicle) => (
                        <option key={vehicle.id} value={vehicle.id}>
                          {vehicle.plate_number} · {vehicle.make} {vehicle.model}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-xs font-semibold text-[var(--color-ink-muted)] sm:col-span-1">
                    Description
                    <input
                      type="text"
                      required
                      maxLength={1000}
                      value={transactionDescription}
                      onChange={(event) => setTransactionDescription(event.target.value)}
                      className="mt-1 w-full rounded-xl border border-[var(--color-surface-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-ink)]"
                    />
                  </label>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleLedgerTransaction("deduction")}
                    disabled={ledgerActionLoading}
                    className="inline-flex items-center gap-2 rounded-xl border border-rose-200 px-4 py-2 text-xs font-bold text-rose-600 disabled:opacity-50"
                  >
                    {ledgerActionLoading ? <Loader2 size={14} className="animate-spin" /> : <Minus size={14} />}
                    Record deduction
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLedgerTransaction("payout")}
                    disabled={ledgerActionLoading}
                    className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
                  >
                    {ledgerActionLoading ? <Loader2 size={14} className="animate-spin" /> : <Wallet size={14} />}
                    Record payout
                  </button>
                  <span className="ml-auto self-center text-xs text-[var(--color-ink-muted)]">
                    Available: {fmtMoney(ledgerSummary?.pending_payout ?? 0)}
                  </span>
                </div>
              </form>

              <div className="overflow-hidden rounded-2xl border border-[var(--color-surface-border)] bg-[var(--color-surface)]">
                <div className="border-b border-[var(--color-surface-border)] px-5 py-4">
                  <h2 className="text-sm font-bold text-[var(--color-ink)]">Transaction ledger</h2>
                </div>
                {ledgerEntries.length === 0 ? (
                  <p className="p-8 text-center text-sm text-[var(--color-ink-muted)]">
                    No earnings, deductions, or payouts have been recorded.
                  </p>
                ) : (
                  <div className="divide-y divide-[var(--color-surface-border)]">
                    {ledgerEntries.map((entry) => (
                      <div key={entry.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[var(--color-ink)]">
                            {entry.vehicle_plate || "All vehicles"} · {entry.transaction_type.replaceAll("_", " ")}
                          </p>
                          <p className="text-xs text-[var(--color-ink-muted)]">{entry.description}</p>
                          <p className="mt-1 text-[10px] text-[var(--color-ink-subtle)]">
                            {new Date(entry.created_at).toLocaleDateString()}
                          </p>
                        </div>
                        <p className={`text-sm font-bold tabular-nums ${
                          entry.transaction_type === "maintenance_deduction" ? "text-rose-600" : "text-[var(--color-ink)]"
                        }`}>
                          {entry.transaction_type === "maintenance_deduction" ? "-" : ""}
                          {fmtMoney(entry.amount)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
      {contractToSign && (
        <InvestorContractSignModal
          contract={contractToSign}
          isOpen
          defaultRole="agency"
          vehiclePlate={vehicles.find((vehicle) => vehicle.id === contractToSign.vehicle_id)?.plate_number}
          onClose={() => setContractToSign(null)}
          onSuccess={() => refreshContracts()}
        />
      )}
      <Modal
        open={contractToDelete !== null}
        onClose={() => setContractToDelete(null)}
        title="Permanently delete unsigned contract?"
        subtitle="This cannot be undone. Contracts with signatures cannot be deleted."
      >
        <div className="space-y-4">
          <p className="text-sm text-[var(--color-ink-muted)]">
            Delete contract {contractToDelete?.contract_number}? This permanently removes the unsigned contract and its stored PDF.
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setContractToDelete(null)}
              className="rounded-xl border border-[var(--color-surface-border)] px-4 py-2 text-sm font-bold text-[var(--color-ink)]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleContractDelete}
              disabled={!contractToDelete || contractActionId === contractToDelete.id}
              className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
            >
              {contractToDelete && contractActionId === contractToDelete.id ? "Deleting..." : "Delete permanently"}
            </button>
          </div>
        </div>
      </Modal>
    </ProfileLayout>
  );
}
