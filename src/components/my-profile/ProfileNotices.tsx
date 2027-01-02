// src/components/my-profile/ProfileNotices.tsx
// Coloured notices at the top of a profile: what needs attention and the buttons that settle it.
import type { Icon } from "@phosphor-icons/react";
import Button from "@/components/ui/Button";

export interface ProfileNotice {
  key: string;
  icon: Icon;
  tone: "warning" | "danger" | "info";
  title: string;
  text: string;
  /** The first is the main one. */
  actions?: { label: string; onClick: () => void }[];
}

const TONE = {
  warning: { box: "border-warning-border bg-warning-bg", text: "text-warning-text" },
  danger: { box: "border-danger-border bg-danger-bg", text: "text-danger-text" },
  info: { box: "border-info-border bg-info-bg", text: "text-info-text" },
} as const;

export default function ProfileNotices({ notices, busy }: { notices: ProfileNotice[]; busy?: boolean }) {
  if (!notices.length) return null;
  return (
    <div className="space-y-3">
      {notices.map((n) => (
        <div
          key={n.key}
          role="status"
          className={`flex flex-col gap-3 rounded-ui border p-4 sm:flex-row sm:items-center sm:justify-between ${TONE[n.tone].box}`}
        >
          <div className={`flex min-w-0 items-start gap-3 ${TONE[n.tone].text}`}>
            <n.icon size={22} weight="bold" aria-hidden="true" className="mt-0.5 shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-semibold">{n.title}</p>
              <p className="mt-0.5 break-words text-sm">{n.text}</p>
            </div>
          </div>
          {!!n.actions?.length && (
            <div className="flex shrink-0 gap-2">
              {n.actions.map((a, i) => (
                <Button
                  key={a.label}
                  variant={i === 0 ? "primary" : "secondary"}
                  disabled={busy}
                  onClick={a.onClick}
                  className="max-sm:flex-1"
                >
                  {a.label}
                </Button>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
