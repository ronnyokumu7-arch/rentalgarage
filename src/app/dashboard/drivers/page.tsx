// src/app/dashboard/drivers/page.tsx
"use client";

import { useSetPageHeader } from "@/context/page-header-context";
import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Signature,
  Users,
  UserCircle,
  Briefcase,
  PencilSimple as Pencil,
  Clock,
  Archive,
  ArrowCounterClockwise as RotateCcw,
} from "@phosphor-icons/react/ssr";
import Modal from "@/components/ui/Modal";
import type { RowAction } from "@/components/ui/DataTable";
import { useDrivers } from "@/hooks/drivers/useDrivers";
import { clientsApi } from "@/lib/api/clients";
import type { DriverListItem, DriverStatus, DriverPayMode, DriverEmploymentType, Client } from "@/lib/types";
import { shownDriverStatus } from "@/lib/drivers/shownStatus";
import { isWholeAmount, NO_CENTS } from "@/lib/whole-money";
import toast from "react-hot-toast";
import type { DriverFilter } from "@/hooks/drivers/useDrivers";
import PremiumTabSwitcher from "@/components/ui/PremiumTabSwitcher";
import DesktopDriversList from "@/components/drivers/DesktopDriversList";
import MobileDriversList from "@/components/drivers/MobileDriversList";
import ReviewVerificationModal from "@/components/client/ReviewVerificationModal";
import PageHeader from "@/components/ui/PageHeader";
import PhoneNumberInput from "@/components/forms/PhoneNumberInput";

/* ──────────────────────────────────────────────────────────────────────
   Tabs config
────────────────────────────────────────────────────────────────────── */

type DriverTab = "company" | "contract";

interface TabItem {
  id: DriverTab;
  label: string;
  icon: React.ElementType;
  hiddenOnMobile?: boolean;
}

const TABS: TabItem[] = [
  { id: "company", label: "Company", icon: Users },
  { id: "contract", label: "Contract", icon: Signature, hiddenOnMobile: true },
];

const VALID_TABS = new Set<DriverTab>(["company", "contract"]);

/* ──────────────────────────────────────────────────────────────────────
   Shared styles / labels
────────────────────────────────────────────────────────────────────── */

const inputClass =
  "w-full px-3 py-2.5 rounded-ui border border-[var(--color-surface-border)] bg-[var(--color-surface)] text-[var(--color-ink)] placeholder-[var(--color-ink-subtle)] focus:ring-2 focus:ring-[var(--color-primary)]/30 focus:border-[var(--color-primary)] outline-none transition-all text-sm";
const labelClass = "block text-2xs font-semibold uppercase tracking-wider text-[var(--color-ink-muted)] mb-1.5";

const emptyForm = {
  full_name: "",
  phone: "",
  email: "",
  id_number: "",
  dl_number: "",
  dl_expiry: "",
  dl_issued_date: "",
  employment_type: "in_house" as DriverEmploymentType,
  client_id: "", // Keep as string for select input, convert to number in submit
  status: "available" as DriverStatus,
  pay_mode: "commission" as DriverPayMode,
  daily_fee: "",
  overtime_hourly_fee: "",
  night_accommodation_fee: "",
  delivery_commission: "",
};

/* ──────────────────────────────────────────────────────────────────────
   Component
────────────────────────────────────────────────────────────────────── */

export default function DriversPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const tabFromUrl = searchParams.get("tab") as DriverTab | null;
  const initialTab: DriverTab = tabFromUrl && VALID_TABS.has(tabFromUrl) ? tabFromUrl : "company";
  const [activeTab, setActiveTab] = useState<DriverTab>(initialTab);

  // Follow the address bar only when it changes (back/forward, links). Reacting
  // to activeTab too flipped a clicked tab back to the old one for a moment,
  // remounting and reloading both tabs.
  useEffect(() => {
    const t = searchParams.get("tab") as DriverTab | null;
    if (t && VALID_TABS.has(t)) setActiveTab(t);
  }, [searchParams]);

  const handleTabChange = (tabId: string) => {
    if (!VALID_TABS.has(tabId as DriverTab)) return;
    const next = tabId as DriverTab;
    if (next === activeTab) return;
    setActiveTab(next);
    router.push(`/dashboard/drivers?tab=${next}`, { scroll: false });
  };

  const {
    loading,
    drivers,
    allDrivers,
    overdueTripCount,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    selectedDriver,
    detailLoading,
    loadDriverDetail,
    clearSelection,
    createDriver,
    updateDriver,
    archiveDriver,
    restoreDriver,
    startVerification,
    refetch,
  } = useDrivers();

  // ✅ Fetch clients for the dropdown
  const [clients, setClients] = useState<Client[]>([]);
  useEffect(() => {
    const fetchClients = async () => {
      try {
        const data = await clientsApi.list();
        setClients(data);
      } catch (e) {
        console.error("Failed to load clients", e);
      }
    };
    fetchClients();
  }, []);

  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;
  const totalPages = Math.max(1, Math.ceil(drivers.length / pageSize));
  const paginatedDrivers = useMemo(
    () => drivers.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    [drivers, currentPage]
  );

  useEffect(() => setCurrentPage(1), [search, statusFilter]);

  // Counted from every driver by the shown status (expired licence = Inactive),
  // so the counts hold while one status is picked.
  const driverMetrics = useMemo(() => {
    const shown = allDrivers.map(shownDriverStatus);
    return {
      total: allDrivers.length,
      available: shown.filter((s) => s === "available").length,
      onTrip: shown.filter((s) => s === "on_trip").length,
      inactive: shown.filter((s) => s === "inactive").length,
      overdueTrip: overdueTripCount,
    };
  }, [allDrivers, overdueTripCount]);

  const statusOptions = useMemo(
    () => [
      { label: "Available", value: "available", count: driverMetrics.available },
      { label: "On Trip", value: "on_trip", count: driverMetrics.onTrip },
      { label: "Inactive", value: "inactive", count: driverMetrics.inactive },
      { label: "Overdue Trip", value: "overdue_trip", count: driverMetrics.overdueTrip },
      { label: "On Leave", value: "on_leave" },
      { label: "Suspended", value: "suspended" },
    ],
    [driverMetrics.available, driverMetrics.onTrip, driverMetrics.inactive, driverMetrics.overdueTrip]
  );

  // ✅ Adapter to bridge the hook's strict type with the component's expected type
  const handleSetStatusFilter = (v: string | null) => {
    setStatusFilter((v || "") as DriverFilter | "");
  };

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ ...emptyForm });
  const set = (k: string, v: string) => setForm((p) => ({ ...p, [k]: v }));

  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [reviewDriverId, setReviewDriverId] = useState<number | null>(null);

  useEffect(() => {
    if (editingId && selectedDriver) {
      setForm({
        full_name: selectedDriver.full_name,
        phone: selectedDriver.phone,
        email: selectedDriver.email || "",
        id_number: selectedDriver.id_number,
        dl_number: selectedDriver.dl_number,
        dl_expiry: selectedDriver.dl_expiry ? selectedDriver.dl_expiry.split("T")[0] : "",
        dl_issued_date: (selectedDriver as any).dl_issued_date
          ? (selectedDriver as any).dl_issued_date.split("T")[0]
          : "",
        employment_type: selectedDriver.employment_type || "in_house",
        client_id: selectedDriver.client_id ? String(selectedDriver.client_id) : "",
        status: selectedDriver.status,
        pay_mode: selectedDriver.pay_mode,
        daily_fee: selectedDriver.daily_fee !== null ? String(selectedDriver.daily_fee) : "",
        overtime_hourly_fee:
          selectedDriver.overtime_hourly_fee !== null ? String(selectedDriver.overtime_hourly_fee) : "",
        night_accommodation_fee:
          selectedDriver.night_accommodation_fee !== null ? String(selectedDriver.night_accommodation_fee) : "",
        delivery_commission:
          selectedDriver.delivery_commission !== null ? String(selectedDriver.delivery_commission) : "",
      });
    }
  }, [editingId, selectedDriver]);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...emptyForm });
    setModalOpen(true);
  };

  const openEdit = (id: number) => {
    setEditingId(id);
    setForm({ ...emptyForm });
    setModalOpen(true);
    loadDriverDetail(id);
  };

  // The name (desktop) and the row (mobile) open the driver's page.
  const openProfile = (id: number) => router.push(`/dashboard/drivers/${id}`);

  const closeModal = () => {
    setModalOpen(false);
    setEditingId(null);
    clearSelection();
  };

  const num = (v: string) => (v.trim() === "" ? undefined : parseFloat(v));

  const handleSubmit = async () => {
    const fees = [form.daily_fee, form.overtime_hourly_fee, form.night_accommodation_fee, form.delivery_commission];
    if (fees.some((fee) => fee.trim() !== "" && !isWholeAmount(fee))) {
      toast.error(`Check the fees. ${NO_CENTS}`);
      return;
    }
    setSaving(true);
    const payload: any = {
      full_name: form.full_name,
      phone: form.phone,
      email: form.email || undefined,
      id_number: form.id_number,
      dl_number: form.dl_number,
      dl_expiry: form.dl_expiry || undefined,
      dl_issued_date: form.dl_issued_date || undefined,
      employment_type: form.employment_type,
      // ✅ Enforce client_id only for client drivers
      client_id: form.employment_type === "client" && form.client_id ? Number(form.client_id) : null,
      status: form.status,
      pay_mode: form.pay_mode,
      daily_fee: num(form.daily_fee),
      overtime_hourly_fee: num(form.overtime_hourly_fee),
      night_accommodation_fee: num(form.night_accommodation_fee),
      delivery_commission: num(form.delivery_commission),
    };
    const ok = editingId ? await updateDriver(editingId, payload) : await createDriver(payload);
    setSaving(false);
    if (ok) closeModal();
  };

  // ✅ Explicit return type fixes the 'variant' string inference error
  const getDriverActions = (driver: DriverListItem & { verification_status?: string }): RowAction<DriverListItem>[] => {
    const vStatus = driver.verification_status || "unverified";

    return [
      {
        label: "View Profile",
        icon: UserCircle,
        onClick: () => openProfile(driver.id),
      },
      {
        label: "Edit Driver",
        icon: Pencil,
        onClick: () => openEdit(driver.id),
      },
      {
        label:
          vStatus === "under_review"
            ? "Review Verification"
            : vStatus === "rejected" || vStatus === "unverified"
              ? "Start Verification"
              : "Suspend Driver",
        icon: vStatus === "under_review" ? Clock : Users,
        variant:
          vStatus === "under_review" || vStatus === "rejected" || vStatus === "unverified" ? "primary" : "default",
        onClick: () => {
          if (vStatus === "under_review") {
            setReviewDriverId(driver.id);
            setReviewModalOpen(true);
          } else {
            startVerification(driver.id);
          }
        },
      },
      driver.is_archived
        ? {
            label: "Restore Driver",
            icon: RotateCcw,
            variant: "primary",
            onClick: () => restoreDriver(driver.id),
          }
        : {
            label: "Archive Driver",
            icon: Archive,
            variant: "danger",
            separator: true,
            onClick: () => archiveDriver(driver.id),
          },
    ];
  };

  const currentTabInfo = useMemo(
    () =>
      ({
        company: {
          title: "Company Drivers",
          description: "In-house driver pool — delivery tasks & chauffeur assignments.",
          icon: <UserCircle size={28} weight="light" className="text-[var(--color-primary)]" aria-hidden="true" />,
        },
        contract: {
          title: "Contract Drivers",
          description: "External contracted drivers, freelancers, and temporary staffing.",
          icon: <Briefcase size={28} weight="light" className="text-[var(--color-primary)]" aria-hidden="true" />,
        },
      })[activeTab],
    [activeTab]
  );

  const getModalSubtitle = () => {
    if (form.employment_type === "client") return "Personal driver linked to a specific client account.";
    if (form.employment_type === "contracted") return "External freelance or contract driver configuration.";
    return "In-house staff driver — compliance & pay configuration.";
  };

  // Phones: the top bar carries the title; the big header shows from sm up.
  useSetPageHeader(currentTabInfo.title, currentTabInfo.description);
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

      {activeTab === "company" ? (
        <>
          <MobileDriversList
            loading={loading}
            paginatedDrivers={paginatedDrivers}
            search={search}
            setSearch={setSearch}
            statusFilter={statusFilter}
            setStatusFilter={handleSetStatusFilter}
            statusOptions={statusOptions}
            activeTab={activeTab}
            handleTabChange={handleTabChange}
            onAddDriver={openCreate}
            onEditDriver={openProfile}
            getDriverActions={getDriverActions}
          />

          <DesktopDriversList
            loading={loading}
            search={search}
            setSearch={setSearch}
            statusFilter={statusFilter}
            setStatusFilter={handleSetStatusFilter}
            statusOptions={statusOptions}
            paginatedDrivers={paginatedDrivers}
            currentPage={currentPage}
            setCurrentPage={setCurrentPage}
            totalPages={totalPages}
            totalItems={drivers.length}
            pageSize={pageSize}
            driverMetrics={driverMetrics}
            onAddDriver={openCreate}
            onEditDriver={openProfile}
            getDriverActions={getDriverActions}
          />
        </>
      ) : (
        <div className="bg-[var(--color-surface)] rounded-ui border border-[var(--color-surface-border)] shadow-[var(--shadow-card)] p-12 flex flex-col items-center justify-center text-center animate-in fade-in animate-duration-300">
          <div className="w-16 h-16 rounded-ui bg-[var(--color-primary-muted)] flex items-center justify-center mb-4">
            <Briefcase size={24} className="text-[var(--color-primary-text)]" aria-hidden="true" />
          </div>
          <h3 className="text-base font-bold text-[var(--color-ink)] mb-2">Contract Drivers Hub</h3>
          <p className="text-sm text-[var(--color-ink-muted)] max-w-md">
            External contractor management, freelance driver invoicing, temporary staffing, and on-demand availability
            tracking coming soon.
          </p>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editingId ? "Edit Driver" : "Add Driver"}
        subtitle={getModalSubtitle()}
        size="md"
      >
        {editingId && detailLoading ? (
          <div className="flex items-center justify-center py-12 text-[var(--color-ink-muted)]">
            <span
              className="w-5 h-5 animate-spin border-2 border-[var(--color-primary)] border-t-transparent rounded-full mr-2"
              aria-hidden="true"
            />{" "}
            Loading driver...
          </div>
        ) : (
          <div className="space-y-4">
            {/* ✅ NEW: Employment Type & Client Link */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>
                  Employment Type <span className="text-[var(--color-danger)]">*</span>
                </label>
                <select
                  className={inputClass}
                  value={form.employment_type}
                  onChange={(e) => {
                    const val = e.target.value as DriverEmploymentType;
                    set("employment_type", val);
                    if (val !== "client") set("client_id", "");
                  }}
                >
                  <option value="in_house">In-House (Staff)</option>
                  <option value="contracted">Contracted (Freelance)</option>
                  <option value="client">Client's Personal Driver</option>
                </select>
              </div>

              {form.employment_type === "client" && (
                <div>
                  <label className={labelClass}>
                    Linked Client <span className="text-[var(--color-danger)]">*</span>
                  </label>
                  <select
                    className={inputClass}
                    value={form.client_id}
                    onChange={(e) => set("client_id", e.target.value)}
                  >
                    <option value="">Select a client...</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.full_name || `${c.first_name} ${c.last_name}`}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>
                  Full Name <span className="text-[var(--color-danger)]">*</span>
                </label>
                <input
                  className={inputClass}
                  value={form.full_name}
                  onChange={(e) => set("full_name", e.target.value)}
                  placeholder="e.g. James Mwangi"
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="new-driver-phone">
                  Phone <span className="text-[var(--color-danger)]">*</span>
                </label>
                <PhoneNumberInput id="new-driver-phone" value={form.phone} onChange={(value) => set("phone", value)} />
              </div>
            </div>

            <div>
              <label className={labelClass}>Email (optional)</label>
              <input
                className={inputClass}
                type="email"
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
                placeholder="driver@company.com"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className={labelClass}>
                  ID Number <span className="text-[var(--color-danger)]">*</span>
                </label>
                <input
                  className={inputClass}
                  value={form.id_number}
                  onChange={(e) => set("id_number", e.target.value)}
                />
              </div>
              <div>
                <label className={labelClass}>
                  DL Number <span className="text-[var(--color-danger)]">*</span>
                </label>
                <input
                  className={inputClass}
                  value={form.dl_number}
                  onChange={(e) => set("dl_number", e.target.value)}
                />
              </div>
              <div>
                <label className={labelClass}>DL Expiry</label>
                <input
                  className={inputClass}
                  type="date"
                  value={form.dl_expiry}
                  onChange={(e) => set("dl_expiry", e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>DL Date of Issue (Optional)</label>
              <input
                className={inputClass}
                type="date"
                value={form.dl_issued_date}
                onChange={(e) => set("dl_issued_date", e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>Status</label>
                <select className={inputClass} value={form.status} onChange={(e) => set("status", e.target.value)}>
                  <option value="available">Available</option>
                  <option value="on_trip">On Trip</option>
                  <option value="on_leave">On Leave</option>
                  <option value="suspended">Suspended</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>Pay Mode</label>
                <select className={inputClass} value={form.pay_mode} onChange={(e) => set("pay_mode", e.target.value)}>
                  <option value="commission">Commission</option>
                  <option value="fixed_per_job">Fixed / Job</option>
                  <option value="payroll">Payroll</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className={labelClass}>Daily Fee</label>
                <input
                  className={inputClass}
                  type="number"
                  step={1}
                  value={form.daily_fee}
                  onChange={(e) => set("daily_fee", e.target.value)}
                  placeholder="—"
                />
              </div>
              <div>
                <label className={labelClass}>OT Hr Fee</label>
                <input
                  className={inputClass}
                  type="number"
                  step={1}
                  value={form.overtime_hourly_fee}
                  onChange={(e) => set("overtime_hourly_fee", e.target.value)}
                  placeholder="—"
                />
              </div>
              <div>
                <label className={labelClass}>Night Fee</label>
                <input
                  className={inputClass}
                  type="number"
                  step={1}
                  value={form.night_accommodation_fee}
                  onChange={(e) => set("night_accommodation_fee", e.target.value)}
                  placeholder="—"
                />
              </div>
              <div>
                <label className={labelClass}>Delivery Comm.</label>
                <input
                  className={inputClass}
                  type="number"
                  step={1}
                  value={form.delivery_commission}
                  onChange={(e) => set("delivery_commission", e.target.value)}
                  placeholder="—"
                />
              </div>
            </div>

            <p className="text-2xs text-[var(--color-ink-muted)]">
              Blank fee fields fall back to your tenant service pricing config. ID/DL numbers are masked in list views.
            </p>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-[var(--color-surface-border)]">
              <button
                onClick={closeModal}
                className="px-5 py-2.5 rounded-ui text-sm font-semibold text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-ink)] transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                disabled={
                  saving ||
                  !form.full_name ||
                  !form.phone ||
                  !form.id_number ||
                  !form.dl_number ||
                  (form.employment_type === "client" && !form.client_id)
                }
                className="px-6 py-2.5 rounded-ui text-sm font-bold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? "Saving..." : editingId ? "Save Changes" : "Create Driver"}
              </button>
            </div>
          </div>
        )}
      </Modal>

      <ReviewVerificationModal
        isOpen={reviewModalOpen}
        onClose={() => {
          setReviewModalOpen(false);
          setReviewDriverId(null);
        }}
        personId={reviewDriverId || 0}
        personType="driver"
        onSuccess={() => {
          if (refetch) refetch();
        }}
      />
    </div>
  );
}
