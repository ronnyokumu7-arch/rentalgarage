// src/components/my-profile/staff/FactModal.tsx
// Edit one of your own details (name, phone or job title).
"use client";

import type { Icon } from "@phosphor-icons/react";
import FormModal from "@/components/forms/FormModal";
import TextField from "@/components/forms/TextField";
import { useProfileFact } from "@/hooks/my-profile/useProfileFact";
import type { MyProfileUpdate } from "@/lib/api/profile";

interface FactModalProps {
  field: keyof MyProfileUpdate;
  label: string;
  title: string;
  subtitle: string;
  initial?: string | null;
  icon: Icon;
  placeholder?: string;
  hint?: string;
  required?: boolean;
  inputMode?: "text" | "tel";
  autoComplete?: string;
  onClose: () => void;
}

export default function FactModal({
  field, label, title, subtitle, initial, icon, placeholder, hint, required, inputMode = "text", autoComplete, onClose,
}: FactModalProps) {
  const form = useProfileFact(field, initial, onClose);
  return (
    <FormModal
      open
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      submitLabel="Save"
      submittingLabel="Saving…"
      submitting={form.submitting}
      submitDisabled={required ? !form.value.trim() : false}
      error={form.fieldError ? null : form.error}
      onSubmit={form.save}
    >
      <TextField
        label={label}
        icon={icon}
        type={inputMode === "tel" ? "tel" : "text"}
        inputMode={inputMode}
        autoComplete={autoComplete}
        placeholder={placeholder}
        value={form.value}
        onChange={(e) => form.setValue(e.target.value)}
        error={form.fieldError}
        hint={hint}
        maxLength={field === "full_name" ? 255 : field === "job_title" ? 100 : 30}
        autoFocus
      />
    </FormModal>
  );
}
