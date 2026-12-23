// src/components/forms/FormModal.tsx
// A modal holding one form: server error on top, Cancel + Submit in the footer.
// Closing is blocked while the form is submitting.
"use client";

import { useId, type FormEvent, type ReactNode } from "react";
import Modal from "@/components/ui/Modal";
import Spinner from "@/components/ui/Spinner";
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
          <button
            type="button"
            onClick={close}
            disabled={submitting}
            className="rounded-ui border border-surface-border px-4 py-2.5 text-sm font-semibold text-ink-secondary transition-colors hover:bg-surface-hover disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="submit"
            form={formId}
            disabled={submitting || submitDisabled}
            aria-busy={submitting}
            className={`${tone === "danger" ? "btn-danger" : "btn-primary"} flex items-center gap-2 rounded-ui px-5 py-2.5 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            {submitting && <Spinner size="sm" color="white" />}
            {submitting ? submittingLabel : submitLabel}
          </button>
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
