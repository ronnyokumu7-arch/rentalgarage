// src/hooks/contracts/useContractLifecycle.ts
"use client";

import { APP_MESSAGES, APP_MESSAGE_TEMPLATES } from "@/lib/app-messages";
import { useState, useEffect } from "react";
import toast from "@/lib/notifications";
import { contractsApi } from "@/lib/api/contracts";
import type { Contract } from "@/lib/types";

export function useContractLifecycle(bookingId: number) {
  const [contract, setContract] = useState<Contract | null>(null);
  const [loading, setLoading] = useState(true);
  const [showShareDrawer, setShowShareDrawer] = useState(false);

  // Fetch contract specifically for this booking
  useEffect(() => {
    const fetchContract = async () => {
      if (!bookingId) return;
      setLoading(true);
      try {
        const data = await contractsApi.list({ booking_id: bookingId });
        setContract(data.length > 0 ? data[0] : null);
      } catch (e) {
        console.warn("Contract fetch failed", e);
        setContract(null);
      } finally {
        setLoading(false);
      }
    };
    fetchContract();
  }, [bookingId]);

  // Generate and copy the public share link
  const handleCopyLink = async () => {
    if (!contract) {
      toast.error(APP_MESSAGES.contractNotFound);
      return; // ✅ FIXED: Explicit return so all paths return undefined
    }
    
    try {
      let shareToken = contract.share_token;
      if (!shareToken) {
        toast.loading("Generating share link...", { duration: 1000 });
        const res = await contractsApi.generateShareLink(contract.id, { skipToast: true });
        shareToken = res.share_token;
        setContract({ ...contract, share_token: shareToken });
      }
      // ✅ FIXED: Updated to match actual route /contracts/view/[token]
      const shareUrl = `${window.location.origin}/contracts/view/${shareToken}`;
      await navigator.clipboard.writeText(shareUrl);
      toast.success(APP_MESSAGES.toastContractLinkCopied);
    } catch (error: any) {
      toast.error(error.response?.data?.detail || APP_MESSAGES.toastFailedToGenerateLink);
    }
  };

  // Open the share drawer
  const handleOpenShareDrawer = () => {
    if (!contract) {
      toast.error(APP_MESSAGES.contractNotFound);
      return; // ✅ FIXED: Explicit return so all paths return undefined
    }
    setShowShareDrawer(true);
  };

  // Send contract via Email/WhatsApp
  const handleSendContract = async (method: "email" | "whatsapp") => {
    if (!contract) return;
    try {
      toast.loading(`Sending via ${method}...`, { duration: 1000 });
      // Calls the backend endpoint to trigger the email
      await contractsApi.sendToClient(contract.id);
      toast.success(APP_MESSAGE_TEMPLATES.contractSentVia(method));
      setShowShareDrawer(false);
    } catch (error: any) {
      toast.error(error.response?.data?.detail || APP_MESSAGES.toastFailedToSendContract);
    }
  };

  return {
    contract,
    loading,
    showShareDrawer,
    setShowShareDrawer,
    handleCopyLink,
    handleOpenShareDrawer,
    handleSendContract,
  };
}
