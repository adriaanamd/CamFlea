import { EmptyState } from "@/components/layout/empty-state";
import { PageTitle } from "@/components/layout/page-title";
import { SignInPrompt } from "@/components/layout/sign-in-prompt";
import { MfaScreen } from "@/features/auth/mfa-screen";
import { useMarketplaceScreen } from "@/features/auth/use-marketplace-screen";
import { camfleaApi, type Notification } from "@/lib/camflea-api";
import { Bell } from "lucide-react";
import { toast } from "sonner";
import { NotificationList, NotificationToolbar } from "./notification-list";

export function NotificationsPage() {
  const screen = useMarketplaceScreen();
  const { data, loadData, navigate, mfaChallengeId } = screen;
  const userId = data?.userId ?? null;
  const notifications = data?.notifications ?? [];
  const profiles = data?.profiles ?? {};
  const unreadCount = notifications.filter((notification) => !notification.is_read).length;
  async function markNotificationRead(notification: Notification) {
    try {
      await camfleaApi.markNotificationRead(notification.id);
      await loadData();
    } catch {
      /* Keep the unread state; the next refresh will retry. */
    }
  }

  async function markAllNotificationsRead() {
    try {
      await camfleaApi.markAllNotificationsRead();
      await loadData();
    } catch {
      toast.error("Could not mark notifications as read.");
    }
  }

  async function openNotification(notification: Notification) {
    await markNotificationRead(notification);
    if (notification.listing_id) {
      await navigate({ to: "/listing/$listingId", params: { listingId: notification.listing_id } });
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
              <NotificationToolbar
                unreadCount={unreadCount}
                onMarkAllRead={() => void markAllNotificationsRead()}
              />
              <NotificationList
                notifications={notifications}
                profiles={profiles}
                onOpen={(item) => void openNotification(item)}
              />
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
