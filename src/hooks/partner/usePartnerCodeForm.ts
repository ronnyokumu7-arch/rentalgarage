// src/hooks/partner/usePartnerCodeForm.ts
"use client";

import { useState } from "react";
import { usePartnerAuth } from "@/context/PartnerAuthProvider";
import { useLoginCodeForm } from "@/hooks/auth/useLoginCodeForm";
import type { PartnerCodeChallenge } from "@/lib/partner/types";

/** Step 2 of a partner signing in: the 6-digit code from the email, and "Remember me". */
export function usePartnerCodeForm(
  challenge: PartnerCodeChallenge,
  resendCode: () => Promise<void>,
  redirectTo?: string | null,
) {
  const { verifyCode } = usePartnerAuth();
  const [remember, setRemember] = useState(false);
  const form = useLoginCodeForm(
    (code) => verifyCode({ challenge: challenge.challenge, code, remember }, redirectTo ?? undefined),
    resendCode,
  );
  return { form, remember, setRemember };
}
