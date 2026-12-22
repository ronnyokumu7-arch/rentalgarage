// src/hooks/my-profile/useMyPasswordChange.ts
// Agency staff: change password from My Profile. Fresh tokens come back for
// this device; every other device is signed out.
"use client";

import { useState, type FormEvent } from "react";
import type { AxiosError } from "axios";
import { useAuth } from "@/context/auth-context";
import { useFormSubmission } from "@/hooks/useFormSubmission";
import { useNewPasswordFields } from "@/hooks/partner/useNewPasswordFields";
import { profileApi } from "@/lib/api/profile";

export function useMyPasswordChange(onChanged?: () => void) {
  const { adoptSession, logout } = useAuth();
  const fields = useNewPasswordFields();
  const submission = useFormSubmission();
  const [currentPassword, setCurrentPassword] = useState("");
  const [changed, setChanged] = useState(false);

  const change = async () => {
    try {
      adoptSession(await profileApi.changePassword(currentPassword, fields.password));
    } catch (error) {
      // Too many wrong current passwords: the server locked the account and
      // ended every session. Let the form say why, then sign out here too.
      if ((error as AxiosError)?.response?.status === 429) window.setTimeout(logout, 3000);
      throw error;
    }
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!currentPassword || !fields.isValid) return;
    setChanged(false);
    void submission.run(change).then((ok) => {
      if (!ok) return;
      setCurrentPassword("");
      fields.reset();
      setChanged(true);
      onChanged?.();
    });
  };

  return { ...fields, ...submission, currentPassword, setCurrentPassword, changed, onSubmit };
}

export type PasswordChangeForm = ReturnType<typeof useMyPasswordChange>;
