// src/hooks/team-member/useTeamMemberActions.ts
// What an admin can do to a team member's account from their profile.
"use client";

import { useState } from "react";
import toast from "@/lib/notifications";
import { getApiErrorMessage } from "@/lib/api-error";
import { teamMembersApi } from "@/lib/api/teamMembers";
import { buildCurrentOriginUrl } from "@/lib/public-links";
import type { User } from "@/lib/types";

export type ConfirmStep = "sign-out" | "suspend" | null;

export function useTeamMemberActions(user: User, onUpdated: (u: User) => void, onSignedOut: () => void) {
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState<ConfirmStep>(null);
  const [error, setError] = useState<string | null>(null);

  /** Errors show inside the confirm window when one is open, otherwise as a toast. */
  const attempt = async (work: () => Promise<void>, fallback: string, inWindow = false) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await work();
    } catch (err) {
      const message = getApiErrorMessage(err, fallback);
      if (inWindow) setError(message);
      else toast.error(message);
    } finally {
      setBusy(false);
    }
  };

  const sendResetLink = () =>
    attempt(async () => {
      await teamMembersApi.sendResetLink(user.id);
      toast.success(`Password reset link sent to ${user.email}.`);
    }, "We couldn't send the reset link. Try again.");

  const sendVerification = () =>
    attempt(async () => {
      const res = await teamMembersApi.sendVerification(user.id);
      if (res.verification_link && typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(buildCurrentOriginUrl(res.verification_link));
        toast.success("The email couldn't be sent, so the verification link is copied. Share it with them.");
      } else {
        toast.success(`Verification email sent to ${user.email}.`);
      }
    }, "We couldn't send the verification email. Try again.");

  const signOutEverywhere = () =>
    attempt(
      async () => {
        const out = await teamMembersApi.signOutEverywhere(user.id);
        setConfirming(null);
        toast.success(out.message);
        onSignedOut();
      },
      "We couldn't sign them out. Try again.",
      true
    );

  const suspend = (reason: string) =>
    attempt(
      async () => {
        onUpdated(await teamMembersApi.suspend(user.id, reason.trim()));
        setConfirming(null);
        toast.success(`${user.full_name} is suspended and can't sign in.`);
      },
      "We couldn't suspend this account. Try again.",
      true
    );

  const reactivate = () =>
    attempt(async () => {
      onUpdated(await teamMembersApi.reactivate(user.id));
      toast.success(`${user.full_name} can sign in again.`);
    }, "We couldn't reactivate this account. Try again.");

  return {
    busy,
    error,
    confirming,
    confirm: (step: ConfirmStep) => {
      setError(null);
      setConfirming(step);
    },
    sendResetLink,
    sendVerification,
    signOutEverywhere,
    suspend,
    reactivate,
  };
}

export type TeamMemberActions = ReturnType<typeof useTeamMemberActions>;
