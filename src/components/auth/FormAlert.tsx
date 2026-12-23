// src/components/auth/FormAlert.tsx
// Inline message above or below a form.
import type { ReactNode } from "react";
import { CheckCircle, Info, WarningCircle } from "@phosphor-icons/react";

type Tone = "error" | "success" | "info" | "warning";

const TONES: Record<Tone, { className: string; Icon: typeof Info; role: "alert" | "status" }> = {
  error: { className: "bg-danger-bg border-danger-border text-danger", Icon: WarningCircle, role: "alert" },
  success: { className: "bg-success-bg border-success-border text-success", Icon: CheckCircle, role: "status" },
  info: { className: "bg-info-bg border-info-border text-info", Icon: Info, role: "status" },
  warning: { className: "bg-warning-bg border-warning-border text-warning-text", Icon: WarningCircle, role: "status" },
};

export default function FormAlert({ tone, children }: { tone: Tone; children: ReactNode }) {
  const { className, Icon, role } = TONES[tone];
  return (
    <div role={role} className={`p-3 rounded-ui border text-xs font-medium flex items-start gap-2 ${className}`}>
      <Icon size={16} weight="fill" className="shrink-0 mt-px" aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}
