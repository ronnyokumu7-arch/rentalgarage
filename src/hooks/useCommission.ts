import { APP_MESSAGES } from "@/lib/app-messages";
import { useState, useEffect, useCallback } from "react";
import { commissionApi, CommissionSummary } from "@/lib/api/commission";
import toast from "@/lib/notifications";

export function useCommission() {
  const [summary, setSummary] = useState<CommissionSummary | null>(null);
  const [loading, setLoading] = useState(true);

  // ✅ FIX: Added 'silent' parameter. Background polls skip loading state and error toasts.
  const fetchSummary = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await commissionApi.getSummary();
      setSummary(res.data);
    } catch (err: any) {
      // 401 is handled by the axios interceptor (redirect to login)
      // 404 means the backend hasn't deployed the commission router yet
      if (err.response?.status === 404) {
        console.warn("[useCommission] Commission endpoint not found (backend may not have deployed yet)");
        return;
      }
      console.error("[useCommission] Failed to fetch summary:", err);
      
      // Only show error toasts on manual fetches, not silent background polls
      if (!silent) {
        toast.error(APP_MESSAGES.toastFailedToLoadCommissionData);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSummary(false); // Initial load (LOUD)
    
    // ✅ Background polling (SILENT) - Refresh every 5 minutes to catch new activations
    const interval = setInterval(() => fetchSummary(true), 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [fetchSummary]);

  return { 
    summary, 
    loading, 
    refetch: () => fetchSummary(false) // Manual refetch is loud
  };
}
