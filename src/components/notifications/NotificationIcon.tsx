// src/components/notifications/NotificationIcon.tsx
// The tinted icon tile for one notification: kind icon, tone colour, unread dot.
import { AVATAR_TONE } from "@/lib/status";
import { notificationKind, notificationTone } from "@/lib/notifications/helpers";
import type { Notification } from "@/lib/types";

interface NotificationIconProps {
  notification: Notification;
  size?: "md" | "lg";
  /** Show the unread dot on the corner. */
  showUnread?: boolean;
}

export default function NotificationIcon({ notification, size = "md", showUnread = false }: NotificationIconProps) {
  const { icon: KindIcon } = notificationKind(notification);
  const box = size === "lg" ? "h-12 w-12" : "h-10 w-10";

  return (
    <span className="relative inline-flex shrink-0">
      <span
        className={`inline-flex items-center justify-center rounded-ui border ${box} ${AVATAR_TONE[notificationTone(notification)]}`}
      >
        <KindIcon size={size === "lg" ? 24 : 20} weight="duotone" aria-hidden="true" />
      </span>
      {showUnread && !notification.is_read && (
        <span
          className="absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-surface bg-primary"
          aria-label="Unread"
        />
      )}
    </span>
  );
}
