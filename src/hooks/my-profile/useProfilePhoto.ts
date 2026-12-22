// src/hooks/my-profile/useProfilePhoto.ts
// Agency staff: choose and upload a new profile photo.
"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { useAuth } from "@/context/auth-context";
import { profileApi } from "@/lib/api/profile";
import { getApiErrorMessage } from "@/lib/api-error";

const MAX_BYTES = 5 * 1024 * 1024;

export function useProfilePhoto() {
  const { updateUser } = useAuth();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const choose = () => inputRef.current?.click();

  const onFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ""; // the same file can be picked again
    if (!file) return;
    if (!file.type.startsWith("image/")) return setError("Choose a photo (JPG, PNG or WebP).");
    if (file.size > MAX_BYTES) return setError("That photo is over 5 MB. Choose a smaller one.");
    setError(null);
    setUploading(true);
    try {
      updateUser(await profileApi.uploadPhoto(file));
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  return { inputRef, choose, onFile, uploading, error, clearError: () => setError(null) };
}
