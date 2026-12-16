import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  NotificationList,
  NotificationToolbar,
} from "@/features/notifications/notification-list";
import type { Notification, Profile } from "@/lib/camflea-api";

describe("notification toolbar", () => {
  it("offers mark-all-read only when unread notifications exist", () => {
    const markAll = vi.fn();
    const { rerender } = render(
      <NotificationToolbar unreadCount={2} onMarkAllRead={markAll} />,
    );

    expect(screen.getByText("2 unread")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /mark all as read/i }));
    expect(markAll).toHaveBeenCalledOnce();

    rerender(<NotificationToolbar unreadCount={0} onMarkAllRead={markAll} />);
    expect(
      screen.queryByRole("button", { name: /mark all as read/i }),
    ).not.toBeInTheDocument();
  });

  it("renders read and unread notifications with sender details and handles click", () => {
    const onOpen = vi.fn();
    const notifications: Notification[] = [
      {
        id: "n-1",
        recipient_id: "me",
        sender_id: "u-1",
        listing_id: "l-1",
        kind: "new_message",
        content: "Asheya sent you a message",
        is_read: false,
        created_at: "2026-11-24T00:00:00.000Z",
      },
      {
        id: "n-2",
        recipient_id: "me",
        sender_id: null,
        listing_id: null,
        kind: "system_update",
        content: "Your listing was approved",
        is_read: true,
        created_at: "2026-11-23T00:00:00.000Z",
      },
    ];
    const profiles: Record<string, Profile> = {
      "u-1": {
        user_id: "u-1",
        first_name: "Asheya",
        last_name: "Mae",
        school: null,
        program: null,
        year_level: null,
        profile_image: null,
        bio: null,
        is_banned: false,
        created_at: "2026-11-01T00:00:00.000Z",
        updated_at: "2026-11-01T00:00:00.000Z",
      },
    };

    render(
      <NotificationList
        notifications={notifications}
        profiles={profiles}
        onOpen={onOpen}
      />,
    );

    const unreadBtn = screen.getByRole("button", {
      name: "Unread notification: Asheya sent you a message",
    });
    expect(unreadBtn).toHaveClass("unread");
    expect(screen.getByText(/Asheya Mae/)).toBeInTheDocument();

    fireEvent.click(unreadBtn);
    expect(onOpen).toHaveBeenCalledWith(notifications[0]);
  });
});
