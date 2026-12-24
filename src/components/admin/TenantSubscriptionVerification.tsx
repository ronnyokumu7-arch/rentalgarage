// src/components/admin/TenantSubscriptionVerification.tsx
"use client";

import { APP_MESSAGES, APP_MESSAGE_TEMPLATES } from "@/lib/app-messages";
import React, { useState, useEffect } from "react";
import {
  CheckCircle,
  XCircle,
  DeviceMobile as Smartphone,
  Buildings as Building2,
  CircleNotch as Loader2,
  ArrowsClockwise as RefreshCw,
  ShieldCheck,
} from "@phosphor-icons/react/ssr";
import toast from "@/lib/notifications";

// ✅ Import the official type directly from the API client
import { subscriptionsApi, SubscriptionRequest } from "@/lib/api/subscriptions";
import CardGrid from "@/components/ui/CardGrid";
import { COL } from "@/components/ui/tableColumns";
import DataTable, { RowAction } from "@/components/ui/DataTable";
import { useLiveRefresh } from "@/hooks/useLiveRefresh";
import { AVATAR_TONE, type StatusInfo } from "@/lib/status";
import TableLink from "@/components/ui/TableLink";

/** Avatar tint per request status, the same tones as the status pills. */
const REQUEST_STATUS: Record<"pending" | "approved" | "rejected", StatusInfo> = {
  pending: { label: "Waiting for approval", tone: "warning" },
  approved: { label: "Approved", tone: "success" },
  rejected: { label: "Rejected", tone: "danger" },
};

export default function TenantSubscriptionVerification() {
  const [requests, setRequests] = useState<SubscriptionRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<number | null>(null);
  const [rejectingId, setRejectingId] = useState<number | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");

  // Fetch pending requests on mount
  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const data = await subscriptionsApi.getPendingRequests();

      // ✅ FIXED: Added safe fallback to guarantee 'requests' state is always an array
      setRequests(data || []);
    } catch (err: any) {
      if (!silent) toast.error(err.response?.data?.detail || APP_MESSAGES.toastFailedToLoadSubscriptionRequests);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  // New requests appear without a refresh.
  useLiveRefresh(fetchRequests, true, ["subscriptions", "tenants"]);

  const handleApprove = async (req: SubscriptionRequest) => {
    setProcessingId(req.id);
    try {
      // ✅ Calls the real backend endpoint which automatically activates the tenant & subscription
      await subscriptionsApi.approveRequest(req.id);
      toast.success(APP_MESSAGE_TEMPLATES.paymentVerified(req.tenant_name || APP_MESSAGES.toastTenant));
      fetchRequests(true); // Refresh the list
    } catch (err: any) {
      toast.error(err.response?.data?.detail || APP_MESSAGES.toastApprovalFailedCheckServerLogs);
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (id: number) => {
    if (!rejectionReason.trim()) {
      toast.error(APP_MESSAGES.rejectionReasonRequired);
      return;
    }

    setProcessingId(id);
    try {
      await subscriptionsApi.rejectRequest(id, rejectionReason.trim());
      toast.success(APP_MESSAGES.paymentRequestRejected);
      setRejectingId(null);
      setRejectionReason("");
      fetchRequests();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || APP_MESSAGES.toastRejectionFailed);
    } finally {
      setProcessingId(null);
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) {
        return "Invalid Date";
      }
      return date.toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch (e) {
      console.error("Date formatting error:", e, dateStr);
      return "Invalid Date";
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center p-20">
        <Loader2 className="animate-spin text-[var(--color-primary)]" size={32} aria-hidden="true" />
      </div>
    );
  }

  // ✅ Reusable actions for both CardGrid and DataTable
  const getActions = (req: SubscriptionRequest): RowAction<SubscriptionRequest>[] => [
    {
      label: "Approve Subscription",
      icon: CheckCircle,
      variant: "primary",
      onClick: () => handleApprove(req),
      disabled: processingId === req.id,
    },
    {
      label: "Reject Subscription",
      icon: XCircle,
      variant: "danger",
      separator: true,
      onClick: () => setRejectingId(req.id),
      disabled: processingId === req.id,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className={`p-2.5 rounded-ui border ${AVATAR_TONE.warning}`}>
            <ShieldCheck size={22} aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[var(--color-ink)]">Subscription Approvals</h2>
            <p className="text-xs text-[var(--color-ink-muted)]">
              Live verification queue for incoming tenant payments.
            </p>
          </div>
        </div>
        <button
          onClick={() => fetchRequests()}
          className="flex items-center gap-2 px-3 py-1.5 rounded-ui text-xs font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] bg-[var(--color-surface-hover)] border border-[var(--color-surface-border)] transition-all"
        >
          <RefreshCw size={14} aria-hidden="true" /> Refresh
        </button>
      </div>

      {/* Main Card */}
      <div className="bg-[var(--color-surface)] border border-[var(--color-surface-border)] rounded-ui overflow-hidden shadow-sm">
        {requests.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-16 text-center">
            <div className={`w-16 h-16 rounded-ui border flex items-center justify-center mb-4 ${AVATAR_TONE.success}`}>
              <CheckCircle size={28} aria-hidden="true" />
            </div>
            <h3 className="text-sm font-bold text-[var(--color-ink)] mb-1">All Caught Up!</h3>
            <p className="text-xs text-[var(--color-ink-muted)] max-w-[240px]">
              No pending payment verifications in the queue right now.
            </p>
          </div>
        ) : (
          <>
            {/* ✅ MOBILE: Reusable CardGrid with Premium Bottom Sheet */}
            <div className="block md:hidden">
              <CardGrid
                data={requests}
                getCardId={(req) => req.id}
                compact={true}
                showGlassEffect={true}
                containerClassName="px-4 py-4"
                rowActions={getActions}
                renderCardHeader={({ item }) => (
                  <div className="flex items-center justify-between w-full">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div
                        className={`w-10 h-10 rounded-ui border flex items-center justify-center flex-shrink-0 ${AVATAR_TONE[REQUEST_STATUS[item.status].tone]}`}
                        title={REQUEST_STATUS[item.status].label}
                      >
                        <ShieldCheck size={18} aria-hidden="true" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-[var(--color-ink)] truncate">
                          {item.tenant_name || `Tenant #${item.tenant_id}`}
                        </p>
                        <p className="text-2xs text-[var(--color-ink-muted)] font-mono">ID: {item.tenant_id}</p>
                      </div>
                    </div>
                  </div>
                )}
                renderCardBody={({ item }) => (
                  <div className="mt-3 pt-3 border-t border-[var(--color-surface-border)]/60 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-2xs font-bold uppercase tracking-wider text-[var(--color-ink-subtle)]">
                        Plan
                      </span>
                      <span className="text-sm font-extrabold text-[var(--color-ink)] capitalize">
                        {item.target_plan === "pro" ? "Pro Fleet" : item.target_plan}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-2xs font-bold uppercase tracking-wider text-[var(--color-ink-subtle)]">
                        Cycle
                      </span>
                      <span className="text-xs text-[var(--color-ink-muted)] capitalize">
                        {item.target_billing_cycle}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-2xs font-bold uppercase tracking-wider text-[var(--color-ink-subtle)]">
                        Reference
                      </span>
                      <span className="flex items-center gap-1.5 font-mono font-bold text-[var(--color-ink)] bg-[var(--color-surface-hover)] px-2 py-1 rounded-ui border border-[var(--color-surface-border)]">
                        <Smartphone size={12} className="text-success-text" aria-hidden="true" />
                        {item.reference_code}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-2xs font-bold uppercase tracking-wider text-[var(--color-ink-subtle)]">
                        Submitted
                      </span>
                      <span className="text-xs text-[var(--color-ink-muted)]">{formatDate(item.created_at)}</span>
                    </div>
                    {item.notes && (
                      <div
                        className="text-2xs text-[var(--color-ink-subtle)] italic truncate max-w-[200px]"
                        title={item.notes}
                      >
                        "{item.notes}"
                      </div>
                    )}
                    {rejectingId === item.id && (
                      <div className="flex items-center gap-2 animate-in fade-in slide-in-from-right-2 animate-duration-200 pt-2">
                        <input
                          type="text"
                          value={rejectionReason}
                          onChange={(e) => setRejectionReason(e.target.value)}
                          placeholder="Reason for rejection..."
                          className="flex-1 px-2 py-1.5 rounded-ui border border-danger-border bg-[var(--color-surface)] text-xs text-[var(--color-ink)] focus:outline-none focus:ring-1 focus:ring-danger"
                          autoFocus
                        />
                        <button
                          onClick={() => handleReject(item.id)}
                          disabled={processingId === item.id}
                          className="p-2 rounded-ui bg-danger text-white hover:bg-danger/90 disabled:opacity-50 transition-all"
                        >
                          {processingId === item.id ? (
                            <Loader2 className="animate-spin" size={16} aria-hidden="true" />
                          ) : (
                            <CheckCircle size={16} aria-hidden="true" />
                          )}
                        </button>
                        <button
                          onClick={() => {
                            setRejectingId(null);
                            setRejectionReason("");
                          }}
                          className="p-2 rounded-ui bg-[var(--color-surface-hover)] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] transition-all"
                        >
                          <XCircle size={16} aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                )}
              />
            </div>

            {/* ✅ DESKTOP: Reusable DataTable */}
            <div className="hidden md:block">
              <DataTable
                data={requests}
                columns={[
                  {
                    header: "Tenant",
                    accessorKey: "tenant_name",
                    meta: COL.identityFlex,
                    cell: ({ row }) => (
                      <div className="flex flex-col">
                        <TableLink href={`/super-admin/agencies/${row.original.tenant_id}`}>
                          {row.original.tenant_name || `Tenant #${row.original.tenant_id}`}
                        </TableLink>
                        <div className="text-2xs text-[var(--color-ink-subtle)] font-mono">
                          ID: {row.original.tenant_id}
                        </div>
                      </div>
                    ),
                  },
                  {
                    header: "Plan & Cycle",
                    accessorKey: "target_plan",
                    meta: { width: 180 },
                    cell: ({ row }) => (
                      <div className="flex flex-col gap-0.5">
                        <span className="font-bold text-[var(--color-ink)] capitalize">
                          {row.original.target_plan === "pro" ? "Pro Fleet" : row.original.target_plan}
                        </span>
                        <span className="text-2xs text-[var(--color-ink-muted)] capitalize bg-[var(--color-surface-hover)] px-1.5 py-0.5 rounded-ui w-fit">
                          {row.original.target_billing_cycle}
                        </span>
                      </div>
                    ),
                  },
                  {
                    header: "Payment Reference",
                    accessorKey: "reference_code",
                    meta: { width: 170 },
                    cell: ({ row }) => (
                      <div className="flex items-center gap-2">
                        <div
                          className={`p-1.5 rounded-ui border ${
                            row.original.payment_method === "mpesa" ? AVATAR_TONE.success : AVATAR_TONE.info
                          }`}
                        >
                          {row.original.payment_method === "mpesa" ? (
                            <Smartphone size={14} aria-hidden="true" />
                          ) : (
                            <Building2 size={14} aria-hidden="true" />
                          )}
                        </div>
                        <span className="font-mono font-bold text-[var(--color-ink)] bg-[var(--color-surface-hover)] px-2 py-1 rounded-ui border border-[var(--color-surface-border)]">
                          {row.original.reference_code}
                        </span>
                      </div>
                    ),
                  },
                  {
                    header: "Submitted",
                    accessorKey: "created_at",
                    meta: COL.date,
                    cell: ({ row }) => (
                      <span className="text-[var(--color-ink-muted)]">{formatDate(row.original.created_at)}</span>
                    ),
                  },
                  {
                    header: "Actions",
                    accessorKey: "actions",
                    meta: { width: 280, align: "right" },
                    cell: ({ row }) => {
                      const req = row.original;
                      return (
                        <div className="flex items-center justify-end gap-2">
                          {rejectingId === req.id ? (
                            <div className="flex items-center gap-2 animate-in fade-in slide-in-from-right-2 animate-duration-200">
                              <input
                                type="text"
                                value={rejectionReason}
                                onChange={(e) => setRejectionReason(e.target.value)}
                                placeholder="Reason..."
                                className="px-2 py-1.5 rounded-ui border border-danger-border bg-[var(--color-surface)] text-xs text-[var(--color-ink)] focus:outline-none focus:ring-1 focus:ring-danger w-40"
                                autoFocus
                              />
                              <button
                                onClick={() => handleReject(req.id)}
                                disabled={processingId === req.id}
                                className="p-2 rounded-ui bg-danger text-white hover:bg-danger/90 disabled:opacity-50 transition-all"
                              >
                                {processingId === req.id ? (
                                  <Loader2 className="animate-spin" size={16} aria-hidden="true" />
                                ) : (
                                  <CheckCircle size={16} aria-hidden="true" />
                                )}
                              </button>
                              <button
                                onClick={() => {
                                  setRejectingId(null);
                                  setRejectionReason("");
                                }}
                                className="p-2 rounded-ui bg-[var(--color-surface-hover)] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] transition-all"
                              >
                                <XCircle size={16} aria-hidden="true" />
                              </button>
                            </div>
                          ) : (
                            <>
                              <button
                                onClick={() => handleApprove(req)}
                                disabled={processingId === req.id}
                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-ui border border-success-border bg-success-bg text-success-text hover:brightness-95 disabled:opacity-50 transition-all font-bold text-xs"
                              >
                                {processingId === req.id ? (
                                  <Loader2 className="animate-spin" size={14} aria-hidden="true" />
                                ) : (
                                  <CheckCircle size={14} aria-hidden="true" />
                                )}
                                Approve
                              </button>
                              <button
                                onClick={() => setRejectingId(req.id)}
                                disabled={processingId === req.id}
                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-ui border border-danger-border bg-danger-bg text-danger-text hover:brightness-95 disabled:opacity-50 transition-all font-bold text-xs"
                              >
                                <XCircle size={14} aria-hidden="true" />
                                Reject
                              </button>
                            </>
                          )}
                        </div>
                      );
                    },
                  },
                ]}
                rowActions={getActions}
                getRowId={(req) => req.id}
                loading={loading}
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
