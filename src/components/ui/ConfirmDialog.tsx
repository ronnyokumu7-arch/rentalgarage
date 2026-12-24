"use client";

import React from "react";
import { Warning as AlertTriangle, Info, Question as HelpCircle } from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";
import Modal from "./Modal";
import Button from "@/components/ui/Button";

type ConfirmVariant = "danger" | "warning" | "info" | "neutral" | "success";

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  variant?: ConfirmVariant;
  confirmLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
  icon?: Icon;
}

const variantConfig: Record<
  ConfirmVariant,
  { icon: Icon; iconBg: string; iconColor: string; confirmVariant: "primary" | "danger" }
> = {
  danger: {
    icon: AlertTriangle,
    iconBg: "bg-danger-bg",
    iconColor: "text-danger",
    confirmVariant: "danger",
  },
  warning: {
    icon: AlertTriangle,
    iconBg: "bg-warning-bg",
    iconColor: "text-warning",
    confirmVariant: "primary",
  },
  info: {
    icon: Info,
    iconBg: "bg-info-bg",
    iconColor: "text-info",
    confirmVariant: "primary",
  },
  neutral: {
    icon: HelpCircle,
    iconBg: "bg-surface-hover",
    iconColor: "text-ink-muted",
    confirmVariant: "primary",
  },
  success: {
    icon: Info,
    iconBg: "bg-success-bg",
    iconColor: "text-success",
    confirmVariant: "primary",
  },
};

export default function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  variant = "danger",
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  loading = false,
  icon: CustomIcon,
}: ConfirmDialogProps) {
  const config = variantConfig[variant];
  const Icon = CustomIcon || config.icon;

  return (
    <Modal open={open} onClose={onClose} size="sm">
      <div className="flex flex-col items-center text-center py-2">
        {/* Icon */}
        <div className={`w-14 h-14 rounded-ui flex items-center justify-center mb-4 ${config.iconBg}`}>
          <Icon size={28} weight="light" className={config.iconColor} aria-hidden="true" />
        </div>

        {/* Title */}
        <h3 className="text-lg font-semibold text-ink mb-2">{title}</h3>

        {/* Message */}
        <p className="text-sm text-ink-muted leading-relaxed max-w-sm">{message}</p>
      </div>

      {/* Actions */}
      <div className="grid grid-cols-2 gap-3 mt-6">
        <Button variant="secondary" onClick={onClose} disabled={loading}>
          {cancelLabel}
        </Button>
        <Button variant={config.confirmVariant} onClick={onConfirm} loading={loading}>
          {loading ? "Processing..." : confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
