import { useState } from "react";
import { Bell } from "lucide-react";
import { toast } from "sonner";

import type { Notification } from "@/entities/notification";
import type { Profile } from "@/entities/student";
import { MfaScreen, type MfaScreenState } from "@/features/email-mfa";
import {
  markAllNotificationsRead as markAllReadApi,
  markNotificationRead as markReadApi,
} from "@/features/manage-notifications";
import { EmptyState } from "@/shared/ui/layout/empty-state";
import { PageTitle } from "@/shared/ui/layout/page-title";
import { SignInPrompt } from "@/shared/ui/layout/sign-in-prompt";
import { NotificationList, NotificationToolbar } from "@/widgets/notification-panel";

export type NotificationsPageScreen = MfaScreenState & {
  data: {
    userId: string | null;
    notifications: Notification[];
    profiles: Record<string, Profile>;
  } | null;
  navigate: (options: { to: "/auth" | "/messages" } | { to: "/listing/$listingId"; params: { listingId: string } }) => Promise<void> | void;
};

export function NotificationsPage({ screen }: { screen: NotificationsPageScreen }) {
  const { data, loadData, navigate, mfaChallengeId } = screen;
  const userId = data?.userId ?? null;
  const notifications = data?.notifications ?? [];
  const profiles = data?.profiles ?? {};
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const unreadCount = notifications.filter((notification) => !notification.is_read).length;
  const visibleNotifications =
    filter === "unread"
      ? notifications.filter((notification) => !notification.is_read)
      : notifications;

  async function markNotificationRead(notification: Notification) {
    try {
      await markReadApi(notification.id);
      await loadData();
    } catch {
      toast.error("Could not update notification status.");
    }
  }

  async function markAllNotificationsRead() {
    try {
      await markAllReadApi();
      await loadData();
    } catch {
      toast.error("Could not mark notifications as read.");
    }
  }

  async function openNotification(notification: Notification) {
    await markNotificationRead(notification);
    if (notification.listing_id) {
      await navigate({
        to: "/listing/$listingId",
        params: { listingId: notification.listing_id },
      });
    } else if (notification.kind.includes("message")) {
      await navigate({ to: "/messages" });
    }
  }

  if (mfaChallengeId) return <MfaScreen screen={screen} />;
  return (
    <div className="legacy-route-content">
      <div className="main-stage">
        <section className="content-view">
          <PageTitle
            eyebrow="A LITTLE CAMPUS UPDATE"
            title="Notifications"
            subtitle="Requests, replies, and the details that move a deal along."
          />
          {!userId ? (
            <SignInPrompt onSignIn={() => void navigate({ to: "/auth" })} />
          ) : notifications.length ? (
            <>
              <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Notification filter">
                <button
                  type="button"
                  aria-pressed={filter === "all"}
                  onClick={() => setFilter("all")}
                  className={`min-h-10 rounded-full border px-4 text-sm font-semibold transition ${
                    filter === "all"
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-foreground hover:border-primary"
                  }`}
                >
                  All ({notifications.length})
                </button>
                <button
                  type="button"
                  aria-pressed={filter === "unread"}
                  onClick={() => setFilter("unread")}
                  className={`min-h-10 rounded-full border px-4 text-sm font-semibold transition ${
                    filter === "unread"
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-foreground hover:border-primary"
                  }`}
                >
                  Unread ({unreadCount})
                </button>
              </div>
              <NotificationToolbar
                unreadCount={unreadCount}
                onMarkAllRead={() => void markAllNotificationsRead()}
              />
              {visibleNotifications.length ? (
                <NotificationList
                  notifications={visibleNotifications}
                  profiles={profiles}
                  onOpen={(item) => void openNotification(item)}
                />
              ) : (
                <EmptyState
                  icon={<Bell size={24} />}
                  title="No unread notifications."
                  copy="Switch back to All to view earlier updates."
                />
              )}
            </>
          ) : (
            <EmptyState
              icon={<Bell size={24} />}
              title="You’re all caught up."
              copy="New requests and messages will show up here."
            />
          )}
        </section>
      </div>
    </div>
  );
}
