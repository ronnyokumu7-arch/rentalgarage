// src/components/agency-partners/dialogs/ReasonModal.tsx
// A confirm step that needs a written reason (suspend, reverse an entry…).
"use client";

import { useState, type ReactNode } from "react";
import FormModal from "@/components/forms/FormModal";
import TextAreaField from "@/components/forms/TextAreaField";

interface ReasonModalProps {
  title: string;
  subtitle?: string;
  description?: ReactNode;
  label?: string;
  submitLabel: string;
  submitting: boolean;
  error?: string | null;
  fieldError?: string;
  tone?: "primary" | "danger";
  onClose: () => void;
  onSubmit: (reason: string) => void;
}

export const MIN_REASON = 3;

export default function ReasonModal({
  title,
  subtitle,
  description,
  label = "Reason",
  submitLabel,
  submitting,
  error,
  fieldError,
  tone = "danger",
  onClose,
  onSubmit,
}: ReasonModalProps) {
  const [reason, setReason] = useState("");
  const trimmed = reason.trim();
  return (
    <FormModal
      open
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      submitLabel={submitLabel}
      submitting={submitting}
      error={error}
      tone={tone}
      submitDisabled={trimmed.length < MIN_REASON}
      onSubmit={() => onSubmit(trimmed)}
    >
      {description && <div className="text-sm text-ink-secondary">{description}</div>}
      <TextAreaField
        label={label}
        required
        autoFocus
        maxLength={500}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        error={fieldError}
        hint="Kept in the activity log."
      />
    </FormModal>
  );
}
