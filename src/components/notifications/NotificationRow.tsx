"use client";

import { X } from "@phosphor-icons/react";
import {
  getTimeAgo,
  getNotificationIcon,
} from "@/lib/notifications/helpers";
import type { Notification } from "@/lib/types"; // ✅ FIX #1: single source of truth

interface NotificationRowProps {
  notification: Notification;
  onTap: () => void;
  onDismiss: () => void;
}

export default function NotificationRow({
  notification,
  onTap,
  onDismiss,
}: NotificationRowProps) {
  return (
    <li
      className="border-b border-[var(--color-surface-border)] last:border-0 transition-all duration-200 hover:bg-[var(--color-surface-hover)] flex"
    >
        <button
          type="button"
          onClick={onTap}
          className="flex-1 min-w-0 text-left p-4 flex gap-3 items-start"
          style={{
            borderLeft: !notification.is_read
              ? "3px solid var(--color-primary)"
              : "3px solid transparent",
          }}
        >
        {/* Icon Area */}
        <div className="mt-1 shrink-0">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                notification.is_read
                  ? "bg-[var(--color-surface-hover)] text-[var(--color-ink-muted)]"
                  : "bg-[var(--color-primary)] text-white shadow-sm"
              }`}
            >
              {/* ✅ FIX #2: real icon from helpers (was a stub returning undefined) */}
              {getNotificationIcon(notification.type)}
            </div>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-bold truncate transition-colors text-[var(--color-ink-primary)]"
            >
              {notification.title}
            </p>
            {!notification.is_read && (
              <span className="w-2 h-2 rounded-full shrink-0 mt-1.5 bg-[var(--color-primary)]" />
            )}
          </div>
          <p className="text-xs mt-1 line-clamp-2 text-[var(--color-ink-muted)]">
            {notification.message}
          </p>
          <p className="text-[10px] mt-2 font-medium uppercase tracking-wide text-[var(--color-ink-subtle)]">
            {/* ✅ FIX #2: getTimeAgo now imported, not duplicated */}
            {getTimeAgo(notification.created_at)}
          </p>
        </div>
      </button>
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          onDismiss();
        }}
        className="self-start mt-3 mr-3 p-1.5 rounded-lg text-[var(--color-ink-subtle)] hover:text-[var(--color-ink-primary)] hover:bg-[var(--color-surface-hover)] transition-colors"
        aria-label="Dismiss notification"
        title="Dismiss notification"
      >
        <X size={16} weight="regular" />
      </button>
    </li>
  );
}
