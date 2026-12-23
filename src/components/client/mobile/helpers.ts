// src/components/client/mobile/helpers.ts
import type { StatusTone } from "@/lib/status";

export const getInitials = (name?: string | null) => {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export const getWhatsAppNumber = (rawPhone?: string | null): string | null => {
  if (!rawPhone) return null;
  const digits = rawPhone.replace(/\D/g, "");
  if (!digits) return null;
  if (digits.startsWith("254")) return digits;
  if (digits.startsWith("0")) return `254${digits.slice(1)}`;
  if (digits.startsWith("7") || digits.startsWith("1")) return `254${digits}`;
  return digits;
};

export function getDLStatus(dlExpiry?: string | null): {
  kind: "none" | "expired" | "expiring" | "valid";
  label: string;
  tone: StatusTone;
} {
  if (!dlExpiry) return { kind: "none", label: "DL not provided", tone: "neutral" };
  const expiry = new Date(dlExpiry);
  if (Number.isNaN(expiry.getTime())) {
    return { kind: "none", label: "DL not provided", tone: "neutral" };
  }
  const diffDays = Math.ceil((expiry.getTime() - Date.now()) / 86_400_000);
  if (diffDays < 0) return { kind: "expired", label: "DL expired", tone: "danger" };
  if (diffDays <= 30) {
    return {
      kind: "expiring",
      label: diffDays === 0 ? "DL expires today" : `DL expires in ${diffDays} day${diffDays === 1 ? "" : "s"}`,
      tone: "warning",
    };
  }
  return { kind: "valid", label: "DL valid", tone: "success" };
}
