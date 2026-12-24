// src/components/notifications/NotificationRow.tsx
// One notification in the panel: tap to read it in full, a quick link to act on it, X to dismiss.
"use client";

import { ArrowRight, X } from "@phosphor-icons/react";
import NotificationIcon from "./NotificationIcon";
import { actionLabelFor, getNotificationActionUrl, getTimeAgo } from "@/lib/notifications/helpers";
import type { Notification } from "@/lib/types";

interface NotificationRowProps {
  notification: Notification;
  onTap: () => void;
  onAction: () => void;
  onDismiss: () => void;
}

export default function NotificationRow({ notification: n, onTap, onAction, onDismiss }: NotificationRowProps) {
  const unread = !n.is_read;
  const hasAction = Boolean(getNotificationActionUrl(n.action_url));

  return (
    <li
      data-notification-row={n.id}
      className={`group relative border-b border-surface-border-subtle last:border-0 transition-colors hover:bg-surface-hover ${
        unread ? "bg-primary-subtle/40" : ""
      }`}
    >
      <button
        type="button"
        onClick={onTap}
        className="flex w-full items-start gap-3 py-3.5 pl-4 pr-11 text-left"
        aria-label={`Open notification: ${n.title}`}
      >
        <NotificationIcon notification={n} showUnread />

        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-2">
            <span
              className={`truncate text-sm ${unread ? "font-bold text-ink-primary" : "font-semibold text-ink-secondary"}`}
            >
              {n.title}
            </span>
            <span className="shrink-0 text-2xs font-medium text-ink-muted">{getTimeAgo(n.created_at)}</span>
          </span>
          <span
            className={`mt-0.5 line-clamp-2 text-xs leading-relaxed ${unread ? "text-ink-secondary" : "text-ink-muted"}`}
          >
            {n.message}
          </span>
        </span>
      </button>

      {hasAction && (
        <button
          type="button"
          onClick={onAction}
          data-notification-action
          className="-mt-1.5 mb-3 ml-[4.25rem] inline-flex items-center gap-1 rounded-ui px-1.5 py-1 text-xs font-semibold text-primary-text transition-colors hover:bg-primary-subtle"
        >
          {actionLabelFor(n)}
          <ArrowRight size={12} weight="bold" aria-hidden="true" />
        </button>
      )}

      <button
        type="button"
        onClick={onDismiss}
        data-notification-dismiss
        className="absolute right-2.5 top-3 rounded-ui p-1.5 text-ink-muted transition-all hover:bg-surface-active hover:text-ink-primary focus-visible:opacity-100 md:opacity-0 md:group-hover:opacity-100"
        aria-label="Dismiss notification"
        title="Dismiss"
      >
        <X size={14} weight="bold" />
      </button>
    </li>
  );
}
