// src/components/client-profile/ClientNotices.tsx
// What needs the agency's attention on this client, at the top of the page.
import type { Icon } from "@phosphor-icons/react";
import { Flag, Prohibit, ShieldCheck, ShieldWarning, WarningCircle } from "@phosphor-icons/react";
import type { Client } from "@/lib/types";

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

export default function ClientNotices({
  client,
  onReview,
  onReactivate,
}: {
  client: Client;
  onReview: () => void;
  onReactivate: () => void;
}) {
  const c = client;
  const notices: Notice[] = [];
  if (c.status === "suspended") {
    notices.push(
      c.verification_status === "verified"
        ? {
            key: "suspended",
            icon: Prohibit,
            tone: "danger",
            title: "Suspended",
            text: "They can't be booked until you reactivate them.",
            action: { label: "Reactivate", onClick: onReactivate },
          }
        : {
            key: "suspended",
            icon: Prohibit,
            tone: "danger",
            title: "Suspended",
            text: "They can't be booked. Finish their verification first, then you can reactivate them.",
          }
    );
  }
  if (c.is_flagged) {
    notices.push({
      key: "flag",
      icon: Flag,
      tone: "danger",
      title: "Flagged by your team",
      text: c.flag_notes || "Check with your team before renting to them.",
    });
  }
  if (c.verification_status === "under_review") {
    notices.push({
      key: "review",
      icon: ShieldWarning,
      tone: "warning",
      title: "Documents waiting for your review",
      text: "They sent their ID and photos. Approve or reject them.",
      action: { label: "Review now", onClick: onReview },
    });
  } else if (c.verification_status === "rejected") {
    notices.push({
      key: "rejected",
      icon: WarningCircle,
      tone: "warning",
      title: "Verification rejected",
      text: c.rejection_notes || "Send a new link so they can try again.",
      action: { label: "Manage verification", onClick: onReview },
    });
  } else if (c.verification_status !== "verified") {
    notices.push({
      key: "unverified",
      icon: ShieldCheck,
      tone: "warning",
      title: c.verification_status === "sent" ? "Verification link sent" : "Not verified yet",
      text:
        c.verification_status === "sent"
          ? "Waiting for them to send their documents."
          : "Send them a verification link before their first rental.",
      action: { label: "Manage verification", onClick: onReview },
    });
  }
  if (!notices.length) return null;

  return (
    <div id="verification" className="scroll-mt-24 space-y-3">
      {notices.map((n) => (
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
              onClick={n.action.onClick}
              className="shrink-0 rounded-ui bg-primary px-4 py-2 text-sm font-semibold text-on-brand transition-opacity hover:opacity-90"
            >
              {n.action.label}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
