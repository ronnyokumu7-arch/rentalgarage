// src/components/notifications/NotificationList.tsx
// The notification panel's list: header actions (mark all read, clear all), All/Unread,
// notifications grouped by day, and calm loading and empty states.
"use client";

import { useState } from "react";
import { BellSimple, Broom, Checks, X } from "@phosphor-icons/react";
import NotificationRow from "./NotificationRow";
import { groupByDay } from "@/lib/notifications/helpers";
import type { Notification } from "@/lib/types";

export type FilterType = "all" | "unread";

interface NotificationListProps {
  notifications: Notification[];
  totalCount: number;
  unreadCount: number;
  isLoading: boolean;
  /** More notifications exist than the panel shows. */
  hasMore: boolean;
  filter: FilterType;
  setFilter: (f: FilterType) => void;
  onMarkAllRead: () => void;
  onClearAll: () => void;
  onItemTap: (n: Notification) => void;
  onItemAction: (n: Notification) => void;
  onDismiss: (n: Notification) => void;
  onClose: () => void;
}

const HEADER_BUTTON =
  "inline-flex items-center gap-1.5 rounded-ui px-2.5 py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40";

export default function NotificationList({
  notifications,
  totalCount,
  unreadCount,
  isLoading,
  hasMore,
  filter,
  setFilter,
  onMarkAllRead,
  onClearAll,
  onItemTap,
  onItemAction,
  onDismiss,
  onClose,
}: NotificationListProps) {
  const [confirmingClear, setConfirmingClear] = useState(false);
  const groups = groupByDay(notifications);

  return (
    <div className="flex min-h-0 flex-1 flex-col" data-notification-list>
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-4 pb-3 pt-4">
        <div className="flex min-w-0 items-center gap-2">
          <h3 className="text-base font-bold text-ink-primary">Notifications</h3>
          {unreadCount > 0 && (
            <span className="rounded-full bg-primary px-2 py-0.5 text-2xs font-bold leading-none text-on-brand">
              {unreadCount} new
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-ui p-1.5 text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink-primary"
          aria-label="Close notifications"
        >
          <X size={18} weight="bold" />
        </button>
      </div>

      {/* Toolbar: All / Unread and the panel-wide actions */}
      <div className="flex items-center justify-between gap-2 border-b border-surface-border px-4 pb-3">
        <div role="tablist" className="inline-flex rounded-ui border border-surface-border bg-surface-sunken p-0.5">
          {(["all", "unread"] as FilterType[]).map((f) => {
            const active = filter === f;
            const count = f === "all" ? totalCount : unreadCount;
            return (
              <button
                key={f}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(f)}
                className={`inline-flex items-center gap-1.5 rounded-ui px-3 py-1 text-xs font-semibold transition-colors ${
                  active ? "bg-surface text-ink-primary shadow-sm" : "text-ink-muted hover:text-ink-primary"
                }`}
              >
                {f === "all" ? "All" : "Unread"}
                {count > 0 && <span className={active ? "text-primary-text" : "text-ink-subtle"}>{count}</span>}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onMarkAllRead}
            disabled={unreadCount === 0}
            className={`${HEADER_BUTTON} text-primary-text hover:bg-primary-subtle`}
            title="Mark all as read"
          >
            <Checks size={14} weight="bold" aria-hidden="true" />
            <span className="hidden sm:inline">Mark all read</span>
            <span className="sm:hidden">Read all</span>
          </button>
          <button
            type="button"
            onClick={() => setConfirmingClear(true)}
            disabled={totalCount === 0}
            data-notification-clear-all
            className={`${HEADER_BUTTON} text-ink-secondary hover:bg-surface-hover hover:text-ink-primary`}
            title="Clear all notifications"
          >
            <Broom size={14} weight="bold" aria-hidden="true" />
            Clear all
          </button>
        </div>
      </div>

      {/* Clear all: one calm confirm step, right where the button was pressed */}
      {confirmingClear && totalCount > 0 && (
        <div
          className="flex items-center justify-between gap-3 border-b border-danger-border bg-danger-bg px-4 py-3"
          data-notification-clear-confirm
        >
          <p className="text-xs text-danger-text">
            <span className="font-bold">
              Clear {totalCount === 1 ? "this notification" : `all ${totalCount} notifications`}?
            </span>{" "}
            They&apos;ll leave this panel.
          </p>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setConfirmingClear(false)}
              className="rounded-ui px-2.5 py-1.5 text-xs font-semibold text-ink-secondary transition-colors hover:bg-surface"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmingClear(false);
                onClearAll();
              }}
              className="rounded-ui bg-danger px-3 py-1.5 text-xs font-bold text-on-brand transition-opacity hover:opacity-90"
            >
              Clear all
            </button>
          </div>
        </div>
      )}

      {/* List */}
      <div className="min-h-0 flex-1 overflow-y-auto md:max-h-[480px]">
        {isLoading ? (
          <ListSkeleton />
        ) : notifications.length === 0 ? (
          <EmptyState unreadOnly={filter === "unread" && totalCount > 0} />
        ) : (
          <>
            {groups.map((group) => (
              <section key={group.heading} aria-label={group.heading}>
                <h4 className="sticky top-0 z-10 border-b border-surface-border-subtle bg-surface/95 px-4 py-1.5 text-2xs font-bold uppercase tracking-wider text-ink-muted backdrop-blur">
                  {group.heading}
                </h4>
                <ul>
                  {group.items.map((n) => (
                    <NotificationRow
                      key={n.id}
                      notification={n}
                      onTap={() => onItemTap(n)}
                      onAction={() => onItemAction(n)}
                      onDismiss={() => onDismiss(n)}
                    />
                  ))}
                </ul>
              </section>
            ))}
            {hasMore && (
              <p className="px-4 py-3 text-center text-2xs text-ink-muted">
                Showing your latest {notifications.length}. Clear some to see older ones.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function ListSkeleton() {
  return (
    <ul aria-label="Loading notifications" className="animate-pulse">
      {[0, 1, 2, 3].map((i) => (
        <li key={i} className="flex gap-3 border-b border-surface-border-subtle px-4 py-4 last:border-0">
          <span className="h-10 w-10 shrink-0 rounded-ui bg-surface-sunken" />
          <span className="flex-1 space-y-2 pt-0.5">
            <span className="block h-3 w-2/3 rounded-full bg-surface-sunken" />
            <span className="block h-2.5 w-full rounded-full bg-surface-sunken" />
            <span className="block h-2.5 w-1/3 rounded-full bg-surface-sunken" />
          </span>
        </li>
      ))}
    </ul>
  );
}

function EmptyState({ unreadOnly }: { unreadOnly: boolean }) {
  return (
    <div className="flex flex-col items-center px-8 py-14 text-center" data-notification-empty>
      <span className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-full border border-surface-border bg-surface-sunken text-ink-muted">
        {unreadOnly ? <Checks size={26} weight="bold" /> : <BellSimple size={26} weight="duotone" />}
      </span>
      <p className="text-sm font-bold text-ink-primary">{unreadOnly ? "You're all caught up" : "No notifications"}</p>
      <p className="mt-1 max-w-[16rem] text-xs leading-relaxed text-ink-muted">
        {unreadOnly
          ? "You've read everything. New updates will show up here."
          : "Bookings, payments, signed contracts and partner requests will show up here as they happen."}
      </p>
    </div>
  );
}
