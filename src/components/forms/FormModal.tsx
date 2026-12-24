// src/components/forms/FormModal.tsx
// A modal holding one form: server error on top, Cancel + Submit in the footer.
// Closing is blocked while the form is submitting.
"use client";

import { useId, type FormEvent, type ReactNode } from "react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import FormAlert from "@/components/auth/FormAlert";

interface FormModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  submitLabel: string;
  /** The close button's words. Default "Cancel"; change it when the form itself cancels something. */
  cancelLabel?: string;
  submittingLabel?: string;
  submitting: boolean;
  /** The server's message when the last attempt failed. */
  error?: string | null;
  tone?: "primary" | "danger";
  submitDisabled?: boolean;
  onSubmit: () => void;
  children: ReactNode;
}

export default function FormModal({
  open,
  onClose,
  title,
  subtitle,
  submitLabel,
  cancelLabel = "Cancel",
  submittingLabel = "Saving…",
  submitting,
  error,
  tone = "primary",
  submitDisabled,
  onSubmit,
  children,
}: FormModalProps) {
  const formId = useId();

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!submitting) onSubmit();
  };

  const close = () => {
    if (!submitting) onClose();
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title={title}
      subtitle={subtitle}
      closeDisabled={submitting}
      footer={
        <div className="flex items-center justify-end gap-3 px-5 py-4 sm:px-6">
          <Button variant="secondary" onClick={close} disabled={submitting}>
            {cancelLabel}
          </Button>
          <Button
            type="submit"
            form={formId}
            variant={tone === "danger" ? "danger" : "primary"}
            loading={submitting}
            disabled={submitDisabled}
          >
            {submitting ? submittingLabel : submitLabel}
          </Button>
        </div>
      }
    >
      <form id={formId} onSubmit={handleSubmit} noValidate className="space-y-4">
        {error && <FormAlert tone="error">{error}</FormAlert>}
        {children}
      </form>
    </Modal>
  );
}
