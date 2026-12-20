import { beforeEach, describe, expect, it, vi } from "vitest";

const invokeMock = vi.hoisted(() => vi.fn());
vi.mock("@/shared/api/transport", () => ({ invokeFunction: invokeMock }));

import { addToCart } from "@/features/add-to-cart";
import { requestPurchase } from "@/features/purchase-listing";

describe("features/add-to-cart & features/purchase-listing", () => {
  beforeEach(() => invokeMock.mockReset());

  it("posts listingId to transactions-cart-add", async () => {
    invokeMock.mockResolvedValueOnce({ ok: true });
    await addToCart("l-1");
    expect(invokeMock).toHaveBeenCalledWith("transactions-cart-add", {
      method: "POST",
      body: { listingId: "l-1" },
    });
  });

  it("posts transactionId to transactions-request", async () => {
    invokeMock.mockResolvedValueOnce({ ok: true });
    await requestPurchase("tx-1");
    expect(invokeMock).toHaveBeenCalledWith("transactions-request", {
      method: "POST",
      body: { transactionId: "tx-1" },
    });
  });
});
