// src/hooks/users/useUserProfile.ts
"use client";

import { APP_MESSAGES, APP_MESSAGE_TEMPLATES } from "@/lib/app-messages";
import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import toast from "@/lib/notifications";
import { usersApi, type UserUpdatePayload } from "@/lib/api/users";
import type { User } from "@/lib/types";

export function useUserProfile() {
  const params = useParams();
  
  // ✅ Safely parse the ID, handling cases where params.id might be an array or undefined
  const rawId = params?.id;
  const userId = rawId ? Number(Array.isArray(rawId) ? rawId[0] : rawId) : null;
  
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchData = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const userData = await usersApi.get(userId);
      setUser(userData);
    } catch (error: any) {
      toast.error(error.response?.data?.detail || APP_MESSAGES.toastFailedToLoadUserProfile);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // ✅ IMPROVED: Strictly typed payload matching our sanitized API client
  const handleUpdateUser = async (data: UserUpdatePayload) => {
    if (!userId) return;
    setActionLoading(true);
    try {
      const updated = await usersApi.update(userId, data);
      setUser(updated);
      toast.success(APP_MESSAGES.toastUserDetailsUpdatedSuccessfully);
    } catch (error: any) {
      const detail = error.response?.data?.detail;
      const errorMsg = Array.isArray(detail) 
        ? detail.map((e: any) => e.msg).join(", ") 
        : (detail || "Failed to update user");
      toast.error(errorMsg);
    } finally {
      setActionLoading(false);
    }
  };

  const handleStatusAction = async (action: "suspend" | "reactivate", reason?: string) => {
    if (!user) return;
    setActionLoading(true);
    try {
      let updated: User;
      if (action === "suspend") {
        updated = await usersApi.suspend(user.id, reason);
        toast.success(APP_MESSAGES.userSuspended, { icon: "⏸️" });
      } else {
        updated = await usersApi.reactivate(user.id);
        toast.success(APP_MESSAGES.toastUserReactivatedSuccessfully2, { icon: "✅" });
      }
      setUser(updated);
    } catch (error: any) {
      toast.error(error.response?.data?.detail || APP_MESSAGE_TEMPLATES.userActionFailed(action));
    } finally {
      setActionLoading(false);
    }
  };

  return {
    user,
    loading,
    actionLoading,
    handleUpdateUser,
    handleStatusAction,
    refetch: fetchData, // Exposed in case parent components need to force a refresh
  };
}
