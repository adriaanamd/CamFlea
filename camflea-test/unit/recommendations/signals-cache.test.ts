import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearSignalsCache,
  getCachedSignals,
  SIGNALS_TTL_MS,
} from "../../../camflea-backend/supabase/functions/intelligence-feed/signals-cache";

describe("intelligence feed signals cache", () => {
  beforeEach(() => {
    clearSignalsCache();
  });

  it("reuses cached signals within TTL and reloads after expiry", async () => {
    const loader = vi
      .fn<() => Promise<{ count: number }>>()
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 2 });

    const first = await getCachedSignals("viewer-1", loader, { now: 1_000 });
    const cached = await getCachedSignals("viewer-1", loader, { now: 1_000 + SIGNALS_TTL_MS - 1 });
    const expired = await getCachedSignals("viewer-1", loader, { now: 1_000 + SIGNALS_TTL_MS });

    expect(first).toEqual({ count: 1 });
    expect(cached).toEqual({ count: 1 });
    expect(expired).toEqual({ count: 2 });
    expect(loader).toHaveBeenCalledTimes(2);
  });

  it("isolates cache entries by viewer key", async () => {
    const ccsLoader = vi.fn().mockResolvedValue({ viewer_department: "ccs" });
    const cbaLoader = vi.fn().mockResolvedValue({ viewer_department: "cba" });

    expect(await getCachedSignals("u-ccs", ccsLoader, { now: 5_000 })).toEqual({
      viewer_department: "ccs",
    });
    expect(await getCachedSignals("u-cba", cbaLoader, { now: 5_000 })).toEqual({
      viewer_department: "cba",
    });
    expect(ccsLoader).toHaveBeenCalledTimes(1);
    expect(cbaLoader).toHaveBeenCalledTimes(1);
  });
});
