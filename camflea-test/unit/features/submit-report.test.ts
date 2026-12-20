import { beforeEach, describe, expect, it, vi } from "vitest";

const invokeMock = vi.hoisted(() => vi.fn());
vi.mock("@/shared/api/transport", () => ({ invokeFunction: invokeMock }));

import { submitReport } from "@/features/submit-report";

describe("features/submit-report", () => {
  beforeEach(() => invokeMock.mockReset());

  it("submits JSON reports without files and FormData reports with evidence files", async () => {
    invokeMock.mockResolvedValueOnce({ ok: true });
    await submitReport("l-1", "u-2", "Scam", "Suspicious link");
    expect(invokeMock).toHaveBeenCalledWith("reports-submit", {
      method: "POST",
      body: { listingId: "l-1", reportedUserId: "u-2", reason: "Scam", details: "Suspicious link" },
    });

    const proof = new File(["img"], "proof.png", { type: "image/png" });
    invokeMock.mockResolvedValueOnce({ ok: true });
    await submitReport("l-1", "u-2", "Scam", "See screenshot", [proof]);
    const call = invokeMock.mock.calls[1]!;
    expect(call[0]).toBe("reports-submit");
    expect(call[1].body).toBeInstanceOf(FormData);
    expect((call[1].body as FormData).getAll("files")).toHaveLength(1);
  });
});
