// src/hooks/partner/usePartnerCodeForm.ts
"use client";

import { useState } from "react";
import { usePartnerAuth } from "@/context/PartnerAuthProvider";
import { useLoginCodeForm } from "@/hooks/auth/useLoginCodeForm";
import { useDeviceLimit } from "@/hooks/auth/useDeviceLimit";
import type { PartnerCodeChallenge } from "@/lib/partner/types";

/** Step 2 of a partner signing in: the code from the email, "Remember me", and the device limit. */
export function usePartnerCodeForm(
  challenge: PartnerCodeChallenge,
  resendCode: () => Promise<void>,
  redirectTo?: string | null,
) {
  const { verifyCode } = usePartnerAuth();
  const [remember, setRemember] = useState(false);
  const devices = useDeviceLimit((code, keep, replaceId) =>
    verifyCode(
      { challenge: challenge.challenge, code, remember: keep, ...(replaceId ? { replace_device_id: replaceId } : {}) },
      redirectTo ?? undefined,
    ),
  );
  const form = useLoginCodeForm((code) => devices.verify(code, remember), resendCode);
  return { form, remember, setRemember, devices };
}
