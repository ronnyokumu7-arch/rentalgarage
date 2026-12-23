// src/components/driver-profile/DriverNotices.tsx
// What needs the agency's attention on this driver, at the top of the page.
import type { Icon } from "@phosphor-icons/react";
import { Archive, Prohibit, ShieldCheck, ShieldWarning, WarningCircle } from "@phosphor-icons/react";
import type { DriverActions } from "@/hooks/driver-profile/useDriverActions";
import type { Driver } from "@/lib/types";

interface Notice {
  key: string;
  icon: Icon;
  tone: "warning" | "danger";
  title: string;
  text: string;
  action?: { label: string; onClick: () => void };
}

const TONE = {
  warning: { box: "border-warning-border bg-warning-bg", text: "text-warning-text" },
  danger: { box: "border-danger-border bg-danger-bg", text: "text-danger-text" },
} as const;

function notices(d: Driver, actions: DriverActions, onReview: () => void): Notice[] {
  const list: Notice[] = [];
  if (d.is_archived) {
    list.push({
      key: "archived",
      icon: Archive,
      tone: "warning",
      title: "Archived",
      text: "They're hidden from your driver list and can't be assigned.",
      action: { label: "Restore", onClick: () => void actions.restore() },
    });
    return list;
  }
  if (d.status === "suspended") {
    list.push({
      key: "suspended",
      icon: Prohibit,
      tone: "danger",
      title: "Suspended",
      text: "They can't be assigned to trips until you make them available again.",
      action: { label: "Make available", onClick: () => void actions.setStatus("available") },
    });
  }
  if (d.verification_status === "under_review") {
    list.push({
      key: "review",
      icon: ShieldWarning,
      tone: "warning",
      title: "Documents waiting for your review",
      text: "They sent their ID and photos. Approve or reject them.",
      action: { label: "Review now", onClick: onReview },
    });
  } else if (d.verification_status === "rejected") {
    list.push({
      key: "rejected",
      icon: WarningCircle,
      tone: "warning",
      title: "Verification rejected",
      text: d.rejection_notes || "Send a new link so they can try again.",
      action: { label: "Send a new link", onClick: () => void actions.sendVerification() },
    });
  } else if (d.verification_status !== "verified") {
    const sent = d.verification_status === "sent";
    list.push({
      key: "unverified",
      icon: ShieldCheck,
      tone: "warning",
      title: sent ? "Verification link sent" : "Not verified yet",
      text: sent ? "Waiting for them to send their documents." : "Send them a link to add their ID and licence photos.",
      action: { label: sent ? "Send a new link" : "Send link", onClick: () => void actions.sendVerification() },
    });
  }
  return list;
}

export default function DriverNotices({
  driver,
  actions,
  onReview,
}: {
  driver: Driver;
  actions: DriverActions;
  onReview: () => void;
}) {
  const list = notices(driver, actions, onReview);
  if (!list.length) return null;
  return (
    <div id="verification" className="scroll-mt-24 space-y-3">
      {list.map((n) => (
        <div
          key={n.key}
          role="status"
          className={`flex flex-col gap-3 rounded-ui border p-4 sm:flex-row sm:items-center sm:justify-between ${TONE[n.tone].box}`}
        >
          <div className="flex items-start gap-3">
            <n.icon size={22} weight="bold" aria-hidden="true" className={`mt-0.5 shrink-0 ${TONE[n.tone].text}`} />
            <div className="min-w-0">
              <p className={`text-sm font-semibold ${TONE[n.tone].text}`}>{n.title}</p>
              <p className={`mt-0.5 text-sm ${TONE[n.tone].text}`}>{n.text}</p>
            </div>
          </div>
          {n.action && (
            <button
              type="button"
              disabled={actions.busy}
              onClick={n.action.onClick}
              className="shrink-0 rounded-ui bg-primary px-4 py-2 text-sm font-semibold text-on-brand transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {n.action.label}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
