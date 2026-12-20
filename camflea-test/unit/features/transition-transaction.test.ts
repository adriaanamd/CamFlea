import { beforeEach, describe, expect, it, vi } from "vitest";

const invokeMock = vi.hoisted(() => vi.fn());
vi.mock("@/shared/api/transport", () => ({ invokeFunction: invokeMock }));

import { transitionTransaction } from "@/features/transition-transaction";

describe("features/transition-transaction", () => {
  beforeEach(() => invokeMock.mockReset());

  it("posts transaction transitions with optional cancellation reason", async () => {
    invokeMock.mockResolvedValueOnce({ ok: true });
    await transitionTransaction("tx-1", "accept");
    expect(invokeMock).toHaveBeenCalledWith("transactions-transition", {
      method: "POST",
      body: { transactionId: "tx-1", action: "accept" },
    });

    invokeMock.mockResolvedValueOnce({ ok: true });
    await transitionTransaction("tx-1", "cancel", "Changed mind");
    expect(invokeMock).toHaveBeenLastCalledWith("transactions-transition", {
      method: "POST",
      body: { transactionId: "tx-1", action: "cancel", reason: "Changed mind" },
    });
  });
});
