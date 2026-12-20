import { beforeEach, describe, expect, it, vi } from "vitest";

const invokeMock = vi.hoisted(() => vi.fn());
vi.mock("@/shared/api/transport", () => ({ invokeFunction: invokeMock }));

import { submitFeedback } from "@/features/submit-feedback";

describe("features/submit-feedback", () => {
  beforeEach(() => invokeMock.mockReset());

  it("posts rating and message to feedback Edge Function", async () => {
    invokeMock.mockResolvedValueOnce({ ok: true });
    await submitFeedback("tx-1", 5, "Smooth meetup!");
    expect(invokeMock).toHaveBeenCalledWith("feedback", {
      method: "POST",
      body: { transactionId: "tx-1", rating: 5, message: "Smooth meetup!" },
    });
  });
});
