// src/hooks/my-profile/useProfileFact.ts
// One editable profile detail (name, phone, job title): its draft and saving.
"use client";

import { useState } from "react";
import { useAuth } from "@/context/auth-context";
import { useFormSubmission } from "@/hooks/useFormSubmission";
import { profileApi, type MyProfileUpdate } from "@/lib/api/profile";

export function useProfileFact(field: keyof MyProfileUpdate, initial: string | null | undefined, onSaved: () => void) {
  const { updateUser } = useAuth();
  const submission = useFormSubmission();
  const [value, setValue] = useState(initial ?? "");

  const save = () =>
    void submission
      .run(async () => {
        const text = value.trim();
        updateUser(await profileApi.update({ [field]: text || null }));
      })
      .then((ok) => {
        if (ok) onSaved();
      });

  return { ...submission, value, setValue, save, fieldError: submission.fieldErrors[field] };
}
