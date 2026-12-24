"use client";

import {
  CheckCircle as CheckCircle2,
  WarningCircle as AlertCircle,
  Warning as AlertTriangle,
  Info,
  X,
} from "@phosphor-icons/react/ssr";
import { toast } from "react-hot-toast";

export interface ToastAction {
  label: string;
  href?: string;
  action: "retry" | "navigate" | "dismiss" | "reload";
}

export interface AppToastResponse {
  type: "error" | "success" | "warning" | "info";
  title: string;
  message: string;
  action?: ToastAction;
  field_errors?: Record<string, string>;
  details?: Record<string, unknown>;
}

interface AppToastProps {
  t: { visible: boolean; id: string };
  response: AppToastResponse;
  onAction?: (action: ToastAction) => void | Promise<void>;
}

const SEVERITY_CONFIG = {
  success: { Icon: CheckCircle2, tile: "bg-success-bg text-success", text: "text-success-text" },
  error: { Icon: AlertCircle, tile: "bg-danger-bg text-danger", text: "text-danger-text" },
  warning: { Icon: AlertTriangle, tile: "bg-warning-bg text-warning", text: "text-warning-text" },
  info: { Icon: Info, tile: "bg-primary-muted text-primary", text: "text-primary-text" },
};

export function AppToast({ t, response, onAction }: AppToastProps) {
  const config = SEVERITY_CONFIG[response.type];
  const Icon = config.Icon;

  const handleActionClick = async () => {
    if (!response.action) return;

    const { action } = response.action;

    try {
      // Let caller hook retry logic (re-fires the original request)
      if (action === "retry" && onAction) {
        await onAction(response.action);
      } else if (action === "navigate" && response.action.href) {
        window.location.href = response.action.href;
      } else if (action === "reload") {
        window.location.reload();
      }
    } catch (err) {
      console.error("[AppToast] Action failed:", err);
    } finally {
      toast.dismiss(t.id);
    }
  };

  const handleDismiss = () => toast.dismiss(t.id);

  return (
    <div
      className={`
        flex gap-3 items-start p-4 rounded-ui border border-surface-border bg-surface text-ink-primary
        shadow-[var(--shadow-dropdown)] min-w-[320px] max-w-[420px]
        ${t.visible ? "animate-in fade-in slide-in-from-top-2 animate-duration-200" : "animate-out fade-out slide-out-to-top-2 animate-duration-200"}
      `}
      role="alert"
      aria-live="assertive"
    >
      {/* Severity Icon */}
      <div className={`flex-shrink-0 w-9 h-9 rounded-ui flex items-center justify-center ${config.tile}`}>
        <Icon size={18} weight="regular" aria-hidden="true" />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold leading-tight text-ink-primary">{response.title}</p>
        <p className="text-xs mt-1 leading-relaxed text-ink-muted">{response.message}</p>

        {/* Action Button */}
        {response.action && (
          <button
            onClick={handleActionClick}
            className={`mt-2 text-xs font-semibold underline underline-offset-2 transition-opacity hover:opacity-80 ${config.text}`}
          >
            {response.action.label}
          </button>
        )}
      </div>

      {/* Dismiss */}
      <button
        onClick={handleDismiss}
        className="flex-shrink-0 p-1 rounded-ui text-ink-subtle transition-colors hover:bg-surface-hover"
        aria-label="Dismiss"
      >
        <X size={14} aria-hidden="true" />
      </button>
    </div>
  );
}
