// src/components/notifications/NotificationFocusView.tsx
// One notification in full: what happened, when, live facts about the record,
// quick links to related records, and the next step as the main button.
"use client";

import { ArrowLeft, ArrowRight, ArrowUpRight, Trash, X } from "@phosphor-icons/react";
import NotificationIcon from "./NotificationIcon";
import NotificationRecordFacts from "./NotificationRecordFacts";
import {
  actionLabelFor,
  fullDateTime,
  getNotificationActionUrl,
  getTimeAgo,
  relatedLinksFor,
} from "@/lib/notifications/helpers";
import type { Notification } from "@/lib/types";

interface NotificationFocusViewProps {
  notification: Notification;
  onBack: () => void;
  onClose: () => void;
  onAction: () => void;
  onOpenLink: (href: string) => void;
  onDismiss: () => void;
}

export default function NotificationFocusView({
  notification: n,
  onBack,
  onClose,
  onAction,
  onOpenLink,
  onDismiss,
}: NotificationFocusViewProps) {
  const actionUrl = getNotificationActionUrl(n.action_url);
  const related = relatedLinksFor(n);

  return (
    <div className="flex min-h-0 flex-1 flex-col md:min-h-[420px]" data-notification-focus>
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-surface-border px-2 py-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-ui px-2 py-1.5 text-xs font-semibold text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink-primary"
        >
          <ArrowLeft size={14} weight="bold" aria-hidden="true" />
          All notifications
        </button>
        <button
          type="button"
          onClick={onClose}
          className="rounded-ui p-1.5 text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink-primary"
          aria-label="Close notifications"
        >
          <X size={18} weight="bold" />
        </button>
      </div>

      {/* Body */}
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5 md:max-h-[440px]">
        <div className="flex items-start gap-4">
          <NotificationIcon notification={n} size="lg" />
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-bold leading-snug text-ink-primary">{n.title}</h2>
            <p className="mt-1 text-xs text-ink-muted">
              {fullDateTime(n.created_at)} · {getTimeAgo(n.created_at)}
            </p>
          </div>
        </div>

        <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink-secondary">{n.message}</p>

        <NotificationRecordFacts notification={n} />

        {related.length > 0 && (
          <section aria-label="Related">
            <p className="mb-2 text-2xs font-bold uppercase tracking-wider text-ink-muted">Related</p>
            <div className="flex flex-wrap gap-2">
              {related.map(({ key, label, href, icon: LinkIcon }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => onOpenLink(href)}
                  data-notification-related={key}
                  className="group inline-flex items-center gap-1.5 rounded-ui border border-surface-border bg-surface px-3 py-1.5 text-xs font-semibold text-ink-secondary transition-colors hover:border-primary/30 hover:text-primary-text"
                >
                  <LinkIcon size={14} weight="duotone" aria-hidden="true" />
                  Open {label.toLowerCase()}
                  <ArrowUpRight size={12} weight="bold" className="text-ink-muted group-hover:text-primary-text" />
                </button>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Footer */}
      <div className="flex gap-2 border-t border-surface-border bg-surface px-4 py-3">
        <button
          type="button"
          onClick={onDismiss}
          data-notification-focus-dismiss
          className={`inline-flex items-center justify-center gap-2 rounded-ui border border-surface-border px-4 py-2.5 text-sm font-semibold text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink-primary ${
            actionUrl ? "" : "flex-1"
          }`}
        >
          <Trash size={16} weight="bold" aria-hidden="true" />
          Dismiss
        </button>
        {actionUrl && (
          <button
            type="button"
            onClick={onAction}
            data-notification-focus-action
            className="btn-primary inline-flex flex-1 items-center justify-center gap-2 rounded-ui px-4 py-2.5 text-sm font-bold"
          >
            {actionLabelFor(n)}
            <ArrowRight size={16} weight="bold" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
