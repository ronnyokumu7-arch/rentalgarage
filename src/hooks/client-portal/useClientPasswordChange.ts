// src/hooks/client-portal/useClientPasswordChange.ts
// A signed-in client changes their portal password. Fits the shared PasswordCard.
"use client";

import { useState, type FormEvent } from "react";
import { useClientAuth } from "@/context/ClientAuthProvider";
import { useFormSubmission } from "@/hooks/useFormSubmission";
import { useNewPasswordFields } from "@/hooks/partner/useNewPasswordFields";

export function useClientPasswordChange() {
  const { changePassword } = useClientAuth();
  const fields = useNewPasswordFields();
  const submission = useFormSubmission();
  const [currentPassword, setCurrentPassword] = useState("");
  const [changed, setChanged] = useState(false);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!currentPassword || !fields.isValid) return;
    setChanged(false);
    void submission
      .run(() => changePassword(currentPassword, fields.password))
      .then((ok) => {
        if (!ok) return;
        setCurrentPassword("");
        fields.reset();
        setChanged(true);
      });
  };

  return { ...fields, ...submission, currentPassword, setCurrentPassword, changed, onSubmit };
}
