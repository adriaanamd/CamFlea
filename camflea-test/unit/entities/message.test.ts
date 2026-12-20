import { beforeEach, describe, expect, it, vi } from "vitest";

const invokeMock = vi.hoisted(() => vi.fn());

vi.mock("@/shared/api/transport", () => ({
  invokeFunction: invokeMock,
}));

import { messageApi, refreshOnMessageEvent } from "@/entities/message";

describe("entities/message", () => {
  beforeEach(() => {
    invokeMock.mockReset();
  });

  it("fetches conversations and participant threads via messages-list", async () => {
    invokeMock.mockResolvedValueOnce([]);
    await messageApi.listConversations();
    expect(invokeMock).toHaveBeenCalledWith("messages-list", {});

    invokeMock.mockResolvedValueOnce([]);
    await messageApi.listThread("user-2");
    expect(invokeMock).toHaveBeenLastCalledWith("messages-list", {
      searchParams: { participantId: "user-2" },
    });
  });

  it("invokes reload callback on realtime message event", () => {
    const reload = vi.fn();
    refreshOnMessageEvent(reload)({ eventType: "INSERT" });
    expect(reload).toHaveBeenCalledTimes(1);
  });
});
