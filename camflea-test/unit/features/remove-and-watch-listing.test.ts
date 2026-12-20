import { beforeEach, describe, expect, it, vi } from "vitest";

const invokeMock = vi.hoisted(() => vi.fn());
vi.mock("@/shared/api/transport", () => ({ invokeFunction: invokeMock }));

import { removeListing } from "@/features/remove-listing";
import { setListingWatch } from "@/features/watch-listing";

describe("features/remove-listing & features/watch-listing", () => {
  beforeEach(() => invokeMock.mockReset());

  it("removes a listing via listings-manage", async () => {
    invokeMock.mockResolvedValueOnce({ ok: true });
    await removeListing("l-1");
    expect(invokeMock).toHaveBeenCalledWith("listings-manage", {
      method: "POST",
      body: { id: "l-1", action: "remove" },
    });
  });

  it("subscribes and unsubscribes listing watches via listing-watch", async () => {
    invokeMock.mockResolvedValueOnce({ ok: true, watching: true });
    await setListingWatch("l-1", "subscribe");
    expect(invokeMock).toHaveBeenCalledWith("listing-watch", {
      method: "POST",
      body: { listingId: "l-1", action: "subscribe" },
    });

    invokeMock.mockResolvedValueOnce({ ok: true, watching: false });
    await setListingWatch("l-1", "unsubscribe");
    expect(invokeMock).toHaveBeenLastCalledWith("listing-watch", {
      method: "POST",
      body: { listingId: "l-1", action: "unsubscribe" },
    });
  });
});
