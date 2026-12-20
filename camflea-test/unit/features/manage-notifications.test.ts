import { beforeEach, describe, expect, it, vi } from "vitest";

const invokeMock = vi.hoisted(() => vi.fn());
vi.mock("@/shared/api/transport", () => ({ invokeFunction: invokeMock }));

import {
  markAllNotificationsRead,
  markNotificationRead,
} from "@/features/manage-notifications";

describe("features/manage-notifications", () => {
  beforeEach(() => invokeMock.mockReset());

  it("marks individual and all notifications read via notifications-read", async () => {
    invokeMock.mockResolvedValueOnce({ ok: true });
    await markNotificationRead("n-1");
    expect(invokeMock).toHaveBeenCalledWith("notifications-read", {
      method: "POST",
      body: { id: "n-1" },
    });

    invokeMock.mockResolvedValueOnce({ ok: true });
    await markAllNotificationsRead();
    expect(invokeMock).toHaveBeenLastCalledWith("notifications-read", {
      method: "POST",
      body: { all: true },
    });
  });
});
