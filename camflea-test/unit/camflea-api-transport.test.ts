import { beforeEach, describe, expect, it, vi } from "vitest";

const invokeMock = vi.hoisted(() => vi.fn());

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { functions: { invoke: invokeMock } },
}));

import { invokeFunction } from "@/lib/api/transport";
import { camfleaApi } from "@/lib/camflea-api";

describe("Edge Function transport", () => {
  beforeEach(() => {
    invokeMock.mockReset();
  });

  it("uses the Edge Function error payload when present", async () => {
    invokeMock.mockResolvedValueOnce({
      data: null,
      error: {
        message: "Edge Function returned a non-2xx status code",
        context: { json: () => Promise.resolve({ error: "Staff access only." }) },
      },
    });

    await expect(invokeFunction("staff-reports")).rejects.toThrow("Staff access only.");
  });

  it("falls back to the original error message when context.json is unavailable", async () => {
    invokeMock.mockResolvedValueOnce({
      data: null,
      error: { message: "Network request failed", context: { status: 0 } },
    });

    await expect(invokeFunction("auth-session")).rejects.toThrow("Network request failed");
  });

  it("routes domain calls to dedicated Edge Functions instead of a monolith", async () => {
    invokeMock.mockResolvedValue({ data: { listings: [], sellers: {} }, error: null });
    await camfleaApi.browseListings();
    expect(invokeMock).toHaveBeenCalledWith("intelligence-feed?scope=browse", { method: "GET" });

    invokeMock.mockResolvedValue({ data: { ok: true }, error: null });
    await camfleaApi.addToCart("listing-1");
    expect(invokeMock).toHaveBeenCalledWith("transactions-cart-add", {
      method: "POST",
      body: { listingId: "listing-1" },
    });
  });

  it("loads a public student profile through the dedicated Edge Function", async () => {
    const studentId = "00000000-0000-4000-8000-000000000001";
    invokeMock.mockResolvedValueOnce({ data: { profile: null, listings: [] }, error: null });
    const getPublicStudentProfile = Reflect.get(camfleaApi, "publicStudentProfile") as
      | ((id: string) => Promise<unknown>)
      | undefined;

    expect(typeof getPublicStudentProfile).toBe("function");
    if (!getPublicStudentProfile) return;

    await getPublicStudentProfile(studentId);

    expect(invokeMock).toHaveBeenCalledWith(`profiles-public-get?id=${studentId}`, {
      method: "GET",
    });
  });
});
