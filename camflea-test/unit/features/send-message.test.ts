import { beforeEach, describe, expect, it, vi } from "vitest";

const invokeMock = vi.hoisted(() => vi.fn());
vi.mock("@/shared/api/transport", () => ({ invokeFunction: invokeMock }));

import { markThreadRead, sendMessage } from "@/features/send-message";

describe("features/send-message", () => {
  beforeEach(() => invokeMock.mockReset());

  it("sends text messages as JSON and photo messages as FormData", async () => {
    invokeMock.mockResolvedValueOnce({ ok: true });
    await sendMessage("u-2", "Still available?", "l-1");
    expect(invokeMock).toHaveBeenCalledWith("messages-send", {
      method: "POST",
      body: { recipientId: "u-2", body: "Still available?", listingId: "l-1" },
    });

    const photo = new File(["bytes"], "photo.png", { type: "image/png" });
    invokeMock.mockResolvedValueOnce({ ok: true });
    await sendMessage("u-2", "Here it is", undefined, [photo]);
    const call = invokeMock.mock.calls[1]!;
    expect(call[0]).toBe("messages-send");
    expect(call[1].body).toBeInstanceOf(FormData);
    expect((call[1].body as FormData).get("recipientId")).toBe("u-2");
    expect((call[1].body as FormData).getAll("photos")).toHaveLength(1);
  });

  it("marks threads read via messages-mark-read", async () => {
    invokeMock.mockResolvedValueOnce(3);
    expect(await markThreadRead("u-2")).toBe(3);
    expect(invokeMock).toHaveBeenCalledWith("messages-mark-read", {
      method: "POST",
      body: { senderId: "u-2" },
    });
  });
});
