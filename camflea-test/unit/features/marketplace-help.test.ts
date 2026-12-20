import { beforeEach, describe, expect, it, vi } from "vitest";

const invokeMock = vi.hoisted(() => vi.fn());
vi.mock("@/shared/api/transport", () => ({ invokeFunction: invokeMock }));

import { askHelp } from "@/features/marketplace-help";

describe("features/marketplace-help", () => {
  beforeEach(() => invokeMock.mockReset());

  it("posts help questions to help-answer Edge Function", async () => {
    invokeMock.mockResolvedValueOnce({ answer: "Meet in the library." });
    const res = await askHelp("Where to meet?", true);
    expect(res.answer).toBe("Meet in the library.");
    expect(invokeMock).toHaveBeenCalledWith("help-answer", {
      method: "POST",
      body: { question: "Where to meet?", useAI: true },
    });
  });
});
