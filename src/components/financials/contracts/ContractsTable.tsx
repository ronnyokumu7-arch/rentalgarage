// src/components/financials/contracts/ContractsTable.tsx
"use client";

import { useRouter } from "next/navigation";
import {
  FileText,
  Download,
  Copy,
  PaperPlaneTilt as Send,
  Prohibit as Ban,
  ArrowCounterClockwise as RotateCcw,
  CalendarDots as CalendarDays,
  User,
  CaretRight as ChevronRight,
  ArrowUpRight,
} from "@phosphor-icons/react/ssr";
import DataTable, { RowAction, ColumnMeta } from "@/components/ui/DataTable";
import CardGrid from "@/components/ui/CardGrid";
import StatusBadge from "@/components/ui/StatusBadge";
import { AVATAR_TONE, contractStatus } from "@/lib/status";
import type { ContractStatus } from "@/lib/types";
import TableLink from "@/components/ui/TableLink";

export type { ContractStatus } from "@/lib/types";

export interface ContractItem {
  id: number;
  contract_number: string;
  booking_id?: number;
  booking_number?: string;
  client_id?: number | null;
  client_name?: string;
  client_phone?: string;
  status: ContractStatus;
  created_at?: string;
  signed_at?: string;
  /** Distinguishes signed sub-states (see StatusBadge). */
  signed_by_client?: boolean;
  /** Handover second-signature timestamp — null until the handover step is done. */
  handover_signed_at?: string | null;
  pdf_url?: string;
  public_token?: string;
}

interface ContractsTableProps {
  data: ContractItem[];
  allData?: ContractItem[];
  onDownload: (id: number) => void;
  onCopyLink: (id: number) => void;
  onSend: (id: number) => void;
  onVoid: (id: number) => void;
  onGenerate?: (bookingId: number) => void;
}

const formatDateShort = (dateStr?: string) => {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "—";
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getFullYear()).slice(-2)}`;
};

/** Date — 13 Mar 2026 (en-GB day-first — matches Fleet / Bookings / Clients) */
const formatDate = (dateStr?: string | null) => {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

export default function ContractsTable({
  data,
  allData,
  onDownload,
  onCopyLink,
  onSend,
  onVoid,
  onGenerate,
}: ContractsTableProps) {
  const router = useRouter();

  const mobileItems = allData || data;

  const getContractActions = (contract: ContractItem): RowAction<ContractItem>[] => {
    const actions: RowAction<ContractItem>[] = [];
    const isVoid = contract.status === "void";

    if (isVoid) {
      if (onGenerate && contract.booking_id) {
        actions.push({
          label: "Regenerate Contract",
          icon: RotateCcw,
          variant: "primary",
          onClick: () => onGenerate(contract.booking_id!),
        });
      }
      return actions;
    }

    actions.push(
      {
        label: "Download PDF",
        icon: Download,
        variant: "default",
        onClick: () => onDownload(contract.id),
      },
      {
        label: "Copy Sign Link",
        icon: Copy,
        variant: "default",
        onClick: () => onCopyLink(contract.id),
      }
    );

    if (contract.status !== "signed") {
      actions.push({
        label: "Send Contract",
        icon: Send,
        variant: "primary",
        separator: true,
        onClick: () => onSend(contract.id),
      });
    }

    actions.push({
      label: "Void Contract",
      icon: Ban,
      variant: "danger",
      separator: true,
      onClick: () => onVoid(contract.id),
    });

    return actions;
  };

  const getPrimaryAction = (contract: ContractItem) => {
    if (contract.status === "draft") {
      return { label: "Send Contract", icon: Send, onClick: () => onSend(contract.id) };
    }
    if (contract.status === "sent") {
      return { label: "Download PDF", icon: Download, onClick: () => onDownload(contract.id) };
    }
    if (contract.status === "void") {
      return null;
    }
    return { label: "Download PDF", icon: Download, onClick: () => onDownload(contract.id) };
  };

  return (
    <div className="w-full">
      {/* ✅ MOBILE: Premium Contract CardGrid with Glass Effect */}
      <div className="block md:hidden">
        <CardGrid
          data={mobileItems}
          getCardId={(c) => c.id}
          compact={true}
          showGlassEffect={true}
          cardClassName="!p-3 hover:!border-[var(--color-primary)]/40 hover:shadow-[0_12px_40px_rgba(0,0,0,0.1)] transition-all duration-300"
          containerClassName="px-2 pb-4"

          renderCardHeader={({ item }) => {
            // The avatar takes the contract status colour, the same as its Status pill.
            const status = contractStatus(item.status, item.signed_by_client, item.handover_signed_at);
            return (
              <div
                className="flex items-center justify-between w-full cursor-pointer"
                onClick={() => {
                  if (item.booking_id) {
                    router.push(`/dashboard/bookings/${item.booking_id}`);
                  }
                }}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="relative flex-shrink-0">
                    <div
                      className={`w-10 h-10 rounded-ui border flex items-center justify-center ${AVATAR_TONE[status.tone]}`}
                      title={status.label}
                    >
                      <FileText size={16} aria-hidden="true" />
                    </div>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-bold text-[var(--color-ink)] truncate tracking-tight">
                        {item.contract_number || `C20260${item.id}`}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 mt-0.5">
                      <User size={10} className="text-[var(--color-ink-subtle)] flex-shrink-0" aria-hidden="true" />
                      <span className="text-2xs text-[var(--color-ink-muted)] truncate">
                        {item.client_name || "Unassigned Client"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 flex-shrink-0">
                  <ChevronRight size={16} className="text-[var(--color-ink-subtle)]" aria-hidden="true" />
                </div>
              </div>
            );
          }}

          renderCardBody={({ item }) => {
            const primaryAction = getPrimaryAction(item);
            return (
              <div className="mt-3 pt-3 border-t border-[var(--color-surface-border)]/60">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <span className="text-3xs font-semibold text-[var(--color-ink-subtle)] uppercase tracking-wider mb-0.5">
                      Booking Ref
                    </span>
                    <p className="text-xs font-bold text-[var(--color-ink)] truncate font-mono">
                      {item.booking_number ? `#${item.booking_number}` : "—"}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 min-w-0">
                    <CalendarDays
                      size={11}
                      className="text-[var(--color-ink-subtle)] flex-shrink-0"
                      aria-hidden="true"
                    />
                    <span className="text-2xs font-semibold text-[var(--color-ink-muted)]">
                      {item.signed_at ? formatDateShort(item.signed_at) : formatDateShort(item.created_at)}
                    </span>
                    <span className="text-3xs text-[var(--color-ink-subtle)]">
                      ({item.signed_at ? "Signed" : "Created"})
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between mb-3">
                  <StatusBadge
                    look="label"
                    {...contractStatus(item.status, item.signed_by_client, item.handover_signed_at)}
                  />
                </div>

                {primaryAction && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      primaryAction.onClick();
                    }}
                    className="w-full mt-1 flex items-center justify-center gap-2 py-2.5 rounded-ui bg-[var(--color-primary)]/10 hover:bg-[var(--color-primary)]/20 border border-[var(--color-primary)]/20 text-[var(--color-primary-text)] transition-all active:scale-[0.98] text-xs font-bold"
                  >
                    {primaryAction.icon && <primaryAction.icon size={13} aria-hidden="true" />}
                    {primaryAction.label}
                    <ArrowUpRight size={13} className="opacity-70" aria-hidden="true" />
                  </button>
                )}
              </div>
            );
          }}

          rowActions={getContractActions}
        />
      </div>

      {/* ✅ DESKTOP: Reusable DataTable */}
      <div className="hidden md:block">
        <DataTable
          data={data}
          columns={[
            /* 1. Booking Ref — flex */
            {
              header: "Booking Ref",
              accessorKey: "booking_number",
              meta: { flex: true, minWidth: 140 } as ColumnMeta,
              cell: ({ row }) => {
                const c = row.original;
                const tooltip = c.contract_number ? `Contract ${c.contract_number}` : undefined;
                const bookingRef = c.booking_number ? `#${c.booking_number}` : "—";

                return (
                  <div className="min-w-0" title={tooltip}>
                    {c.booking_id ? (
                      <TableLink
                        href={`/dashboard/bookings/${c.booking_id}`}
                       
                        className="font-mono"
                      >
                        {bookingRef}
                      </TableLink>
                    ) : (
                      <span className="text-sm text-[var(--color-ink-muted)] font-mono">—</span>
                    )}
                  </div>
                );
              },
            },
            /* 2. Client — 220px */
            {
              header: "Client",
              accessorKey: "client_name",
              meta: { width: 220 } as ColumnMeta,
              cell: ({ row }) => {
                const { client_id: clientId, client_name: clientName } = row.original;
                return clientId && clientName ? (
                  <TableLink href={`/dashboard/clients/${clientId}`}>
                    {clientName}
                  </TableLink>
                ) : (
                  <span className="text-sm text-[var(--color-ink-muted)] truncate">
                    {clientName || "Unassigned Client"}
                  </span>
                );
              },
            },
            /* 3. Status — 130px — StatusBadge with signed sub-states */
            {
              header: "Status",
              accessorKey: "status",
              meta: { width: 170 } as ColumnMeta,
              cell: ({ row }) => (
                <StatusBadge
                  look="label"
                  {...contractStatus(
                    row.original.status,
                    row.original.signed_by_client,
                    row.original.handover_signed_at
                  )}
                />
              ),
            },
            /* 4. Date Sent — 130px */
            {
              header: "Date Sent",
              id: "date_sent",
              meta: { width: 130 } as ColumnMeta,
              cell: ({ row }) => {
                const c = row.original as any;
                const sent = c.sent_at ?? c.created_at;
                return (
                  <span className="text-sm text-[var(--color-ink-muted)] whitespace-nowrap">{formatDate(sent)}</span>
                );
              },
            },
            /* 5. Date Signed — 130px */
            {
              header: "Date Signed",
              accessorKey: "signed_at",
              meta: { width: 130 } as ColumnMeta,
              cell: ({ row }) => {
                const c = row.original;
                return (
                  <span className="text-sm text-[var(--color-ink-muted)] whitespace-nowrap">
                    {formatDate(c.signed_at || c.created_at)}
                  </span>
                );
              },
            },
          ]}
          rowActions={getContractActions}
          getRowId={(c) => c.id}
          loading={false}
          currentPage={1}
          totalPages={1}
          totalItems={data.length}
          pageSize={7}
          onPageChange={() => {}}
          viewMode="desktop"
        />
      </div>
    </div>
  );
}
