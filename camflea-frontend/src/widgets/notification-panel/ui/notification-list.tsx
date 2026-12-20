import { Button } from "@/shared/ui/button";
import type { Notification } from "@/entities/notification";
import type { Profile } from "@/entities/student";
import { nameOf, shortDate } from "@/lib/marketplace-format";
import { Bell } from "lucide-react";

export function NotificationToolbar({
  unreadCount,
  onMarkAllRead,
}: {
  unreadCount: number;
  onMarkAllRead: () => void;
}) {
  return (
    <div className="notification-toolbar">
      <span>{unreadCount} unread</span>
      {unreadCount > 0 && (
        <Button variant="outline" size="sm" onClick={onMarkAllRead}>
          Mark all as read
        </Button>
      )}
    </div>
  );
}

export function NotificationList({
  notifications,
  profiles,
  onOpen,
}: {
  notifications: Notification[];
  profiles: Record<string, Profile>;
  onOpen: (notification: Notification) => void;
}) {
  return (
    <div className="notification-list">
      {notifications.map((item) => {
        const sender = item.sender_id ? profiles[item.sender_id] : undefined;
        return (
          <button
            type="button"
            className={`notification-row ${item.is_read ? "read" : "unread"}`}
            key={item.id}
            onClick={() => onOpen(item)}
            aria-label={`${item.is_read ? "Read" : "Unread"} notification: ${item.content}`}
          >
            <span className="notification-media" aria-hidden="true">
              {sender ? (
                <span className="notification-avatar">
                  <img
                    src={sender.profile_image ?? "/camflea-assets/avatar-placeholder.png"}
                    alt=""
                  />
                </span>
              ) : (
                <span className="notification-symbol">
                  <Bell size={17} />
                </span>
              )}
              {sender ? (
                <span className="notification-badge">
                  <Bell size={10} />
                </span>
              ) : null}
            </span>
            <span className="notification-copy">
              <strong>{item.content}</strong>
              <span>
                {sender ? `${nameOf(sender)} · ` : ""}
                {item.kind.replaceAll("_", " ")} · {shortDate(item.created_at)}
              </span>
            </span>
            {!item.is_read && <span className="notification-unread" aria-hidden="true" />}
          </button>
        );
      })}
    </div>
  );
}
