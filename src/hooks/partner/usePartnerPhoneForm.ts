// src/hooks/partner/usePartnerPhoneForm.ts
// The partner edits their own phone number (the agency is told by the server).
"use client";

import { useState } from "react";
import { usePartnerAuth } from "@/context/PartnerAuthProvider";
import { useFormSubmission } from "@/hooks/useFormSubmission";

const ALLOWED = /^\+?[0-9 ()-]+$/;

/** Same rule as the server: 9 to 15 digits, only + (first), spaces, brackets and dashes. */
export function phoneProblem(value: string): string | null {
  const v = value.trim();
  if (!v) return null;
  const digits = v.replace(/\D/g, "").length;
  if (!ALLOWED.test(v) || digits < 9 || digits > 15)
    return "Enter a phone number like +254 712 345 678 or 0712 345 678.";
  return null;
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
