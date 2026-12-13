// src/hooks/bookings/useClientProfile.ts
"use client";

import { APP_MESSAGES, APP_MESSAGE_TEMPLATES } from "@/lib/app-messages";
import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import toast from "@/lib/notifications";

import { clientsApi } from "@/lib/api/clients";
import { invoicesApi } from "@/lib/api/invoices";
import { contractsApi } from "@/lib/api/contracts";
import type { Client, Invoice, Contract } from "@/lib/types";
import { useLiveRefresh } from "@/hooks/useLiveRefresh";

export interface ClientStats {
  totalBookings: number;
  totalRevenue: number;
  activeContracts: number;
  outstandingBalance: number;
  currencyCode: string;
}

export function useClientProfile() {
  const params = useParams();
  const clientId = Number(params.id);

  const [client, setClient] = useState<Client | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [stats, setStats] = useState<ClientStats>({
    totalBookings: 0,
    totalRevenue: 0,
    activeContracts: 0,
    outstandingBalance: 0,
    currencyCode: "KES",
  });
  
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchData = useCallback(async () => {
    if (!clientId) return;
    setLoading(true);
    try {
      const clientData = await clientsApi.get(clientId);
      setClient(clientData);

      const bookings = await clientsApi.getBookings(clientId);
      const clientBookingIds = bookings.map((b) => b.id);

      const [allInvoices, allContracts] = await Promise.allSettled([
        invoicesApi.list(),
        contractsApi.list(),
      ]);

      const validInvoices = allInvoices.status === "fulfilled" ? allInvoices.value : [];
      const validContracts = allContracts.status === "fulfilled" ? allContracts.value : [];

      const clientInvoices = validInvoices.filter((inv) => clientBookingIds.includes(inv.booking_id!));
      const clientContracts = validContracts.filter((c) => c.booking_id && clientBookingIds.includes(c.booking_id));

      const totalBookings = bookings.length;
      const totalRevenue = clientInvoices.reduce((sum, inv) => sum + Number(inv.amount_paid || 0), 0);
      const activeContracts = clientContracts.filter((c) => c.status !== "void").length;
      const outstandingBalance = clientInvoices
        .filter((inv) => inv.status !== "paid" && inv.status !== "void")
        .reduce((sum, inv) => sum + (Number(inv.amount_due || 0) - Number(inv.amount_paid || 0)), 0);

      setStats({
        totalBookings,
        totalRevenue,
        activeContracts,
        outstandingBalance,
        currencyCode: clientInvoices[0]?.currency_code || "KES",
      });

      setInvoices(
        clientInvoices
          .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
          .slice(0, 3)
      );
      setContracts(
        clientContracts
          .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
          .slice(0, 3)
      );
    } catch (error: any) {
      toast.error(error.response?.data?.detail || APP_MESSAGES.toastFailedToLoadClientProfile);
    } finally {
      setLoading(false);
    }
  }, [clientId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useLiveRefresh(fetchData, Boolean(clientId), 60_000);

  const handleUpdateClient = async (data: Partial<Client>) => {
    setActionLoading(true);
    try {
      const cleanData: any = {};
      for (const [key, value] of Object.entries(data)) {
        if (value !== null) {
          cleanData[key] = value;
        }
      }

      const updated = await clientsApi.update(clientId, cleanData);
      setClient(updated);
      toast.success(APP_MESSAGES.detailsUpdated);
    } catch (error: any) {
      toast.error(error.response?.data?.detail || APP_MESSAGES.toastFailedToUpdateDetails);
    } finally {
      setActionLoading(false);
    }
  };

  const handleUploadDocument = async (
    type: "avatar" | "id_front" | "dl_front",
    file: File
  ) => {
    setActionLoading(true);
    try {
      let updated: Client;
      
      if (type === "avatar") {
        updated = await clientsApi.uploadAvatar(clientId, file);
      } else if (type === "id_front") {
        updated = await clientsApi.uploadIdFront(clientId, file);
      } else if (type === "dl_front") {
        updated = await clientsApi.uploadDlFront(clientId, file);
      } else {
        throw new Error("Invalid upload type");
      }

      setClient(updated);
      toast.success(APP_MESSAGE_TEMPLATES.clientDocumentUploaded(type));
    } catch (error: any) {
      toast.error(error.response?.data?.detail || APP_MESSAGES.toastUploadFailed);
    } finally {
      setActionLoading(false);
    }
  };

  const handleStatusAction = async (action: "suspend" | "reactivate") => {
    if (!client) return;
    setActionLoading(true);
    try {
      let updated: Client;
      if (action === "suspend") {
        updated = await clientsApi.suspend(client.id);
        toast.success(APP_MESSAGES.clientSuspended, { icon: "⏸️" });
      } else {
        updated = await clientsApi.reactivate(client.id);
        const wasPending = client.status === "pending";
        toast.success(
          wasPending ? APP_MESSAGES.toastClientVerifiedSuccessfully : APP_MESSAGES.toastClientReactivatedSuccessfully2,
          { icon: "✅" }
        );
      }
      setClient(updated);
    } catch (error: any) {
      toast.error(error.response?.data?.detail || APP_MESSAGE_TEMPLATES.clientActionFailed(action));
    } finally {
      setActionLoading(false);
    }
  };

  // ✅ FIX 1: Changed client.name to client.full_name
  const getClientDisplayName = () => {
    if (!client) return "";
    return client.full_name || "";
  };

  // ✅ FIX 2: Changed client.driver_license_number to client.dl_number
  const getClientDlNumber = () => {
    if (!client) return "";
    return client.dl_number || "";
  };

  return {
    client,
    invoices,
    contracts,
    stats,
    loading,
    actionLoading,
    handleUpdateClient,
    handleUploadDocument,
    handleStatusAction,
    getClientDisplayName,
    getClientDlNumber,
  };
}
