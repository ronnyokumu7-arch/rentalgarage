// src/hooks/team-member/useTeamMember.ts
// Loads one team member for their profile page; quiet, so the page shows its own message.
"use client";

import { useCallback, useEffect, useState } from "react";
import { usersApi } from "@/lib/api/users";
import type { User } from "@/lib/types";
import { useLiveRefresh } from "@/hooks/useLiveRefresh";

export function useTeamMember(userId: number | null) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // `silent` re-reads (live changes) keep the member shown if they fail.
  const refetch = useCallback(
    async (silent = false) => {
      if (!userId) {
        setLoading(false);
        return;
      }
      try {
        setUser(await usersApi.get(userId));
      } catch {
        if (!silent) setUser(null);
      } finally {
        setLoading(false);
      }
    },
    [userId]
  );

  useEffect(() => {
    void refetch();
  }, [refetch]);

  useLiveRefresh(refetch, Boolean(userId), ["users"]);

  return { user, setUser, loading, refetch: () => refetch(true) };
}
