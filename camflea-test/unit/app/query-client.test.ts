import { describe, expect, it } from "vitest";

import { createAppQueryClient } from "@/app/config/query-client";

describe("app/config/query-client", () => {
  it("returns an isolated QueryClient instance on every call (SSR-safe)", () => {
    const first = createAppQueryClient();
    const second = createAppQueryClient();

    expect(first).not.toBe(second);
    first.setQueryData(["marketplace", "bootstrap"], { userId: "alice" });
    expect(second.getQueryData(["marketplace", "bootstrap"])).toBeUndefined();
  });
});
