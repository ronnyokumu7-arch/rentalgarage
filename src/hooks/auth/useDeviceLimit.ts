// src/hooks/auth/useDeviceLimit.ts
// State for the device-limit step: the same sign-in code is sent again with
// the device to replace, or without remembering.
"use client";

import { useRef, useState } from "react";
import { useFormSubmission } from "@/hooks/useFormSubmission";
import type { DeviceLimit } from "@/lib/types";

/** `send(code, remember, replaceId)` resolves with a new limit, or null once signed in. */
export function useDeviceLimit(
  send: (code: string, remember: boolean, replaceId?: number) => Promise<DeviceLimit | null>
) {
  const [limit, setLimit] = useState<DeviceLimit | null>(null);
  const [replacingId, setReplacingId] = useState<number | null>(null);
  const lastCode = useRef("");
  const choice = useFormSubmission();

  /** First try with the typed code; remembers it for the choice that may follow. */
  const verify = async (code: string, remember: boolean) => {
    lastCode.current = code;
    const result = await send(code, remember);
    if (result) setLimit(result);
  };

  const finish = (remember: boolean, replaceId?: number) => {
    setReplacingId(replaceId ?? null);
    void choice.run(async () => {
      const result = await send(lastCode.current, remember, replaceId);
      if (result) setLimit(result);
    });
  };

  return {
    limit,
    verify,
    replace: (deviceId: number) => finish(true, deviceId),
    skip: () => finish(false),
    submitting: choice.submitting,
    replacingId,
    error: choice.error,
  };
}
