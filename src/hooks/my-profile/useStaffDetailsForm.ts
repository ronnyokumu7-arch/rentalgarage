// src/hooks/my-profile/useStaffDetailsForm.ts
// A staff member's own name and phone, edited together and saved once.
// Job title and department are set by the agency (tasks are routed by job title).
"use client";

import { useState } from "react";
import { useAuth } from "@/context/auth-context";
import { useFormSubmission } from "@/hooks/useFormSubmission";
import { profileApi } from "@/lib/api/profile";
import type { User } from "@/lib/types";

export function useStaffDetailsForm(user: User, onSaved: () => void) {
  const { updateUser } = useAuth();
  const submission = useFormSubmission();
  const [fullName, setFullName] = useState(user.full_name ?? "");
  const [phone, setPhone] = useState(user.phone_number ?? "");

  const changed =
    fullName.trim() !== (user.full_name ?? "") ||
    phone.trim() !== (user.phone_number ?? "");

  const save = () =>
    void submission
      .run(async () => {
        updateUser(
          await profileApi.update({
            full_name: fullName.trim(),
            phone_number: phone.trim() || null,
          }),
        );
      })
      .then((ok) => {
        if (ok) onSaved();
      });

  return {
    ...submission,
    fullName, setFullName,
    phone, setPhone,
    canSave: changed && Boolean(fullName.trim()),
    save,
  };
}
