// src/hooks/partner/usePartnerChangePassword.ts
"use client";

import { useState, type FormEvent } from "react";
import { usePartnerAuth } from "@/context/PartnerAuthProvider";
import { useFormSubmission } from "@/hooks/useFormSubmission";
import { useNewPasswordFields } from "@/hooks/partner/useNewPasswordFields";

export function usePartnerChangePassword() {
  const { changePassword } = usePartnerAuth();
  const fields = useNewPasswordFields();
  const submission = useFormSubmission();
  const [currentPassword, setCurrentPassword] = useState("");
  const [changed, setChanged] = useState(false);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!currentPassword || !fields.isValid) return;
    setChanged(false);
    void submission
      .run(() => changePassword({ current_password: currentPassword, new_password: fields.password }))
      .then((ok) => {
        if (!ok) return;
        setCurrentPassword("");
        fields.reset();
        setChanged(true);
      });
  };

  return { ...fields, ...submission, currentPassword, setCurrentPassword, changed, onSubmit };
}
