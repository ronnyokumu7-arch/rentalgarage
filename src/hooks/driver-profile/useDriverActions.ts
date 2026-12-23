// src/hooks/driver-profile/useDriverActions.ts
// What the agency can do from a driver's page: change their status, send a
// verification link, archive or restore.
"use client";

import { useState } from "react";
import { getApiErrorMessage } from "@/lib/api-error";
import { driverProfileApi } from "@/lib/api/driverProfile";
import toast from "@/lib/notifications";
import { buildCurrentOriginUrl } from "@/lib/public-links";
import type { Driver, DriverStatus } from "@/lib/types";

export type DriverConfirm = "suspend" | "archive" | "link" | null;

const STATUS_DONE: Record<DriverStatus, string> = {
  available: "Marked as available.",
  on_trip: "Marked as on a trip.",
  on_leave: "Marked as on leave.",
  suspended: "Driver suspended.",
};

export function useDriverActions(driver: Driver | null, onChanged: (d: Driver) => void) {
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState<DriverConfirm>(null);
  const [link, setLink] = useState<string | null>(null);

  const attempt = async (work: (d: Driver) => Promise<void>) => {
    if (busy || !driver) return;
    setBusy(true);
    try {
      await work(driver);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
      setConfirming((c) => (c === "link" ? null : c));
    } finally {
      setBusy(false);
    }
  };

  return {
    busy,
    confirming,
    link,
    confirm: (step: DriverConfirm) => setConfirming(step),
    setStatus: (status: DriverStatus) =>
      attempt(async (d) => {
        onChanged(await driverProfileApi.update(d.id, { status }));
        setConfirming(null);
        toast.success(STATUS_DONE[status]);
      }),
    sendVerification: () =>
      attempt(async (d) => {
        setLink(null);
        setConfirming("link");
        const res = await driverProfileApi.startVerification(d.id);
        setLink(buildCurrentOriginUrl(res.verification_link));
        onChanged({ ...d, verification_status: "sent" });
      }),
    archive: () =>
      attempt(async (d) => {
        onChanged(await driverProfileApi.archive(d.id));
        setConfirming(null);
        toast.success("Driver archived. You can restore them any time.");
      }),
    restore: () =>
      attempt(async (d) => {
        onChanged(await driverProfileApi.restore(d.id));
        toast.success("Driver restored.");
      }),
  };
}

export type DriverActions = ReturnType<typeof useDriverActions>;
