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

  const markAsReadMutation = useMarkNotificationAsRead();
  const markAllAsReadMutation = useMarkAllNotificationsAsRead();
  const dismissMutation = useDismissNotification();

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

  const handleActionClick = () => {
    const url = getNotificationActionUrl(selectedNotification?.action_url);
    if (url) {
      close();
      router.push(url);
    } else {
      close();
    }
  };

  return (
    <div className="relative" ref={containerRef}>
      {/* Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative flex w-9 h-9 rounded-xl items-center justify-center text-[var(--color-ink-muted)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-ink-primary)] transition-all duration-200 active:scale-95"
        aria-label="Notifications"
      >
        <Bell size={20} weight={unreadCount > 0 ? "fill" : "regular"} />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 bg-[var(--status-cancelled)]" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[var(--status-cancelled)]" />
          </span>
        )}
      </button>

      {/* Desktop Popover */}
      {isOpen && (
        <div className="hidden md:block absolute right-0 mt-2 w-96 rounded-xl shadow-2xl border z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-200 bg-[var(--color-surface)] border-[var(--color-surface-border)]">
          {selectedNotification ? (
            <NotificationFocusView
              notification={selectedNotification}
              onBack={() => setSelectedNotification(null)}
              onClose={close}
              onAction={handleActionClick}
              onDismiss={() => handleDismiss(selectedNotification)}
            />
          ) : (
            <NotificationList
              notifications={notifications}
              totalCount={globalTotalCount}
              unreadCount={unreadCount}
              isLoading={isLoading}
              filter={filter}
              setFilter={setFilter}
              onClose={close}
              onMarkAllRead={() => markAllAsReadMutation.mutate()}
              onItemTap={handleItemTap}
              onDismiss={handleDismiss}
            />
          )}
        </div>
      )}

      {/* Mobile Bottom Sheet */}
      {isOpen &&
        createPortal(
          <div
            className="md:hidden fixed inset-0 z-[9999] flex flex-col bg-black/50 backdrop-blur-sm animate-in fade-in duration-200"
          >
            <div
              className="absolute inset-0 z-0"
              onClick={close}
              aria-hidden="true"
            />
            <div
              ref={sheetRef}
              className="relative z-10 mt-auto w-full max-h-[90dvh] rounded-t-3xl overflow-hidden flex flex-col shadow-2xl animate-in slide-in-from-bottom duration-300 bg-[var(--color-surface)] pb-24 pointer-events-auto"
            >
              <div className="w-full flex justify-center pt-3 pb-1">
                <div className="w-12 h-1.5 rounded-full bg-[var(--color-ink-subtle)] opacity-40" />
              </div>

              {selectedNotification ? (
                <NotificationFocusView
                  notification={selectedNotification}
                  onBack={() => setSelectedNotification(null)}
                  onClose={close}
                  onAction={handleActionClick}
                  onDismiss={() => handleDismiss(selectedNotification)}
                  isMobile
                />
              ) : (
                <NotificationList
                  notifications={notifications}
                  totalCount={globalTotalCount}
                  unreadCount={unreadCount}
                  isLoading={isLoading}
                  filter={filter}
                  setFilter={setFilter}
                  onMarkAllRead={() => markAllAsReadMutation.mutate()}
                  onItemTap={handleItemTap}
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
