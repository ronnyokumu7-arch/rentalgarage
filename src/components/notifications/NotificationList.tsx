"use client";

import { Checks, X, Bell } from "@phosphor-icons/react";
import NotificationRow from "./NotificationRow";
import type { Notification } from "@/lib/types"; // ✅ FIX: single source of truth

export type FilterType = "all" | "unread";

interface NotificationListProps {
  notifications: Notification[];
  totalCount: number;
  unreadCount: number;
  isLoading: boolean;
  filter: FilterType;
  setFilter: (f: FilterType) => void;
  onMarkAllRead: () => void;
  onItemTap: (n: Notification) => void;
  onDismiss: (n: Notification) => void;
  onClose: () => void;
}

export default function NotificationList({
  notifications,
  totalCount,
  unreadCount,
  isLoading,
  filter,
  setFilter,
  onMarkAllRead,
  onItemTap,
  onDismiss,
  onClose,
}: NotificationListProps) {
  return (
    <>
      {/* Header */}
      <div className="flex items-center justify-between p-4 pb-3 border-b border-[var(--color-surface-border)]">
        <div>
          <h3 className="font-bold text-base text-[var(--color-ink-primary)]">Notifications</h3>
          <p className="text-[11px] text-[var(--color-ink-muted)] mt-0.5">Recent activity and updates</p>
        </div>
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onClose();
          }}
          className="p-1 rounded-md text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-hover)] transition-colors"
          aria-label="Close notifications"
        >
          <X size={20} weight="regular" />
        </button>
      </div>

      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-[var(--color-surface-border)]">
          <div className="flex items-center gap-3">
            {(["all", "unread"] as FilterType[]).map((f) => {
              const count = f === "all" ? totalCount : unreadCount;
              const isActive = filter === f;
              return (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`relative text-xs font-semibold pb-2 capitalize transition-colors ${
                    isActive
                      ? "text-[var(--color-primary)]"
                      : "text-[var(--color-ink-muted)] hover:text-[var(--color-ink-primary)]"
                  }`}
                >
                  {f} {count > 0 && <span className="opacity-60">({count})</span>}
                  {isActive && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[var(--color-primary)] rounded-full" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1">
            {unreadCount > 0 && (
              <button
                onClick={onMarkAllRead}
                className="text-[10px] font-semibold flex items-center gap-1 px-2 py-1 rounded text-[var(--color-primary)] hover:bg-[var(--color-primary-muted)] transition-colors"
                title="Mark all as read"
              >
                <Checks size={12} weight="bold" />
                <span className="hidden sm:inline">Mark all read</span>
              </button>
            )}
          </div>
        </div>

      {/* List */}
      <div className="overflow-y-auto max-h-[60vh] md:max-h-[500px]">
        {isLoading ? (
          <div className="p-8 text-center text-sm text-[var(--color-ink-muted)]">
            Loading...
          </div>
        ) : notifications.length === 0 ? (
          <div className="p-12 text-center">
            {filter === "unread" ? (
              <>
                <Checks size={40} className="mx-auto mb-3 opacity-30 text-[var(--color-primary)]" />
                <p className="text-sm font-semibold text-[var(--color-ink-primary)]">
                  You're all caught up!
                </p>
                <p className="text-xs mt-1 text-[var(--color-ink-muted)]">
                  New notifications will show up here.
                </p>
              </>
            ) : (
              <>
                <Bell size={40} className="mx-auto mb-3 opacity-30 text-[var(--color-ink-muted)]" />
                <p className="text-sm font-semibold text-[var(--color-ink-primary)]">
                  No notifications yet.
                </p>
                <p className="text-xs mt-1 text-[var(--color-ink-muted)]">
                  We'll notify you when something happens.
                </p>
              </>
            )}
          </div>
        ) : (
          <ul>
            {notifications.map((n) => (
              <NotificationRow
                key={n.id}
                notification={n}
                onTap={() => onItemTap(n)}
                onDismiss={() => onDismiss(n)}
              />
            ))}
          </ul>
        )}
      </div>

      {/* Mobile Hint */}
    </>
  );
}
