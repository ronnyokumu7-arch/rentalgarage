// src/components/ui/ConfirmDestructiveModal.tsx
"use client";

import { useEffect, useState } from "react";
import Modal from "./Modal";
import Button from "@/components/ui/Button";

interface ConfirmDestructiveModalProps {
  open: boolean;
  title: string;
  message: string;
  /** The string the user must type to confirm (e.g. tenant name). */
  confirmWord: string;
  confirmLabel?: string;
  dangerVariant?: "danger" | "warning";
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDestructiveModal({
  open,
  title,
  message,
  confirmWord,
  confirmLabel = "Confirm",
  dangerVariant = "danger",
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDestructiveModalProps) {
  const [input, setInput] = useState("");
  const canConfirm = input === confirmWord;

  useEffect(() => {
    if (open) setInput("");
  }, [open]);

  if (!open) return null;

  return (
    <Modal open={open} onClose={onCancel} title={title} subtitle={message} size="sm" bodyClassName="p-0">
      <div className="p-5 space-y-3">
        <div>
          <span className="label">
            Type <strong className="font-mono">{confirmWord}</strong> to confirm
          </span>
          <input
            autoFocus
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={confirmWord}
            className="input font-mono"
            onKeyDown={(e) => {
              if (e.key === "Enter" && canConfirm) onConfirm();
            }}
          />
        </div>

        <div className="flex items-center gap-2 pt-2">
          <Button variant="secondary" onClick={onCancel} disabled={loading} className="flex-1">
            Cancel
          </Button>
          <Button
            variant={dangerVariant === "danger" ? "danger" : "primary"}
            onClick={onConfirm}
            disabled={!canConfirm}
            loading={loading}
            className="flex-1"
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
