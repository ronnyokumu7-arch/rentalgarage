// src/hooks/partner/usePartnerPhoneForm.ts
// The partner edits their own phone number (the agency is told by the server).
"use client";

import { useState } from "react";
import { usePartnerAuth } from "@/context/PartnerAuthProvider";
import { useFormSubmission } from "@/hooks/useFormSubmission";
import { PHONE_HINT, isPossiblePhone, toStandardPhone } from "@/lib/phone";

/** Same rule as the server: the right length for the number's country. */
export function phoneProblem(value: string): string | null {
  const v = value.trim();
  if (!v) return null;
  return isPossiblePhone(toStandardPhone(v)) ? null : PHONE_HINT;
}

export function usePartnerPhoneForm(onDone: () => void) {
  const { partner, updateContact } = usePartnerAuth();
  const submission = useFormSubmission();
  const [phone, setPhone] = useState(partner?.phone_number ?? "");
  const [touched, setTouched] = useState(false);

  const problem = phoneProblem(phone);
  const unchanged = phone.trim() === (partner?.phone_number ?? "");

  const submit = async () => {
    setTouched(true);
    if (problem) return;
    if (unchanged) return onDone();
    const cleaned = phone.trim().split(/\s+/).join(" ");
    if (await submission.run(() => updateContact({ phone_number: cleaned || null }))) onDone();
  };

  return {
    phone,
    setPhone,
    fieldError: (touched && problem) || submission.fieldErrors.phone_number,
    onBlur: () => setTouched(true),
    error: submission.fieldErrors.phone_number ? null : submission.error,
    submitting: submission.submitting,
    submit,
  };
}
