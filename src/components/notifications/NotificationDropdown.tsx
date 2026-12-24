"use client";

import { useState, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { Bell } from "@phosphor-icons/react";
import { useClickOutside } from "@/hooks/useClickOutside";
import {
  useNotifications,
  useNotificationCounts,
  useMarkNotificationAsRead,
  useMarkAllNotificationsAsRead,
  useDismissNotification,
  useClearAllNotifications,
} from "@/hooks/notifications";
import NotificationList from "./NotificationList";
import NotificationFocusView from "./NotificationFocusView";
import type { Notification } from "@/lib/types";
import { getNotificationActionUrl } from "@/lib/notifications/helpers";

export default function NotificationDropdown() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState<Notification | null>(null);
  const [filter, setFilter] = useState<"all" | "unread">("all");

  const containerRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const refs = useMemo(() => [containerRef, sheetRef], []);

  const { data: countsData } = useNotificationCounts();
  const unreadCount = countsData?.unread_count ?? 0;
  const globalTotalCount = countsData?.total_count ?? 0;

  const { data: listData, isLoading } = useNotifications({ filter, page: 1, per_page: 50 });
  const notifications = listData?.items ?? [];
  const hasMore = listData?.has_more ?? false;

  const markAsReadMutation = useMarkNotificationAsRead();
  const markAllAsReadMutation = useMarkAllNotificationsAsRead();
  const dismissMutation = useDismissNotification();
  const clearAllMutation = useClearAllNotifications();

  const close = () => {
    setIsOpen(false);
    setSelectedNotification(null);
    setFilter("all");
  };

  useClickOutside(close, refs);

  // ✅ SINGLE ITEM: Tap opens detail view AND marks as read.
  const handleItemTap = (n: Notification) => {
    if (!n.is_read) {
      markAsReadMutation.mutate(n.id);
      setSelectedNotification({ ...n, is_read: true });
      return;
    }
    setSelectedNotification(n);
  };

  const handleDismiss = (notification: Notification) => {
    dismissMutation.mutate({ id: notification.id, isUnread: !notification.is_read });
    if (selectedNotification?.id === notification.id) setSelectedNotification(null);
  };

  // Leave the panel for a page (the main action or a related link).
  const openPage = (href: string, n?: Notification) => {
    if (n && !n.is_read) markAsReadMutation.mutate(n.id);
    close();
    router.push(href);
  };

  const handleItemAction = (n: Notification) => {
    const url = getNotificationActionUrl(n.action_url);
    if (url) openPage(url, n);
  };

  const handleClearAll = () => {
    setSelectedNotification(null);
    clearAllMutation.mutate();
  };

  return (
    <div className="relative" ref={containerRef}>
      {/* Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative flex w-9 h-9 rounded-ui items-center justify-center text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-ink-primary)] transition-all duration-200 active:scale-95"
        aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"}
      >
        <Bell size={20} weight={unreadCount > 0 ? "fill" : "regular"} />
        {unreadCount > 0 && (
          <span
            className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full border-2 border-surface bg-danger px-1 text-3xs font-bold leading-none text-on-brand"
            data-notification-badge
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {/* Desktop Popover */}
      {isOpen && (
        <div className="hidden md:flex md:flex-col absolute right-0 mt-2 w-[26rem] rounded-ui shadow-2xl border z-50 overflow-hidden animate-in fade-in zoom-in-95 animate-duration-200 bg-[var(--color-surface)] border-[var(--color-surface-border)]">
          {selectedNotification ? (
            <NotificationFocusView
              notification={selectedNotification}
              onBack={() => setSelectedNotification(null)}
              onClose={close}
              onAction={() => handleItemAction(selectedNotification)}
              onOpenLink={(href) => openPage(href)}
              onDismiss={() => handleDismiss(selectedNotification)}
            />
          ) : (
            <NotificationList
              notifications={notifications}
              totalCount={globalTotalCount}
              unreadCount={unreadCount}
              isLoading={isLoading}
              hasMore={hasMore}
              filter={filter}
              setFilter={setFilter}
              onClose={close}
              onMarkAllRead={() => markAllAsReadMutation.mutate()}
              onClearAll={handleClearAll}
              onItemTap={handleItemTap}
              onItemAction={handleItemAction}
              onDismiss={handleDismiss}
            />
          )}
        </div>
      )}

      {/* Mobile Bottom Sheet */}
      {isOpen &&
        createPortal(
          <div className="md:hidden fixed inset-0 z-[9999] flex flex-col bg-black/50 backdrop-blur-sm animate-in fade-in animate-duration-200">
            <div className="absolute inset-0 z-0" onClick={close} aria-hidden="true" />
            <div
              ref={sheetRef}
              className="relative z-10 mt-auto w-full max-h-[90dvh] rounded-t-ui overflow-hidden flex flex-col shadow-2xl animate-in slide-in-from-bottom animate-duration-300 bg-[var(--color-surface)] pb-24 pointer-events-auto"
            >
              <div className="w-full flex justify-center pt-3 pb-1">
                <div className="w-12 h-1.5 rounded-full bg-[var(--color-ink-subtle)] opacity-40" />
              </div>

              {selectedNotification ? (
                <NotificationFocusView
                  notification={selectedNotification}
                  onBack={() => setSelectedNotification(null)}
                  onClose={close}
                  onAction={() => handleItemAction(selectedNotification)}
                  onOpenLink={(href) => openPage(href)}
                  onDismiss={() => handleDismiss(selectedNotification)}
                />
              ) : (
                <NotificationList
                  notifications={notifications}
                  totalCount={globalTotalCount}
                  unreadCount={unreadCount}
                  isLoading={isLoading}
                  hasMore={hasMore}
                  filter={filter}
                  setFilter={setFilter}
                  onMarkAllRead={() => markAllAsReadMutation.mutate()}
                  onClearAll={handleClearAll}
                  onItemTap={handleItemTap}
                  onItemAction={handleItemAction}
                  onDismiss={handleDismiss}
                  onClose={close}
                />
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
