import { afterEach, describe, expect, it, vi } from "vitest";

import { createSupabaseFetch, isNewSupabaseApiKey } from "@/shared/api/supabase/fetch";

describe("shared/api/supabase/fetch", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("identifies opaque Supabase publishable and secret keys", () => {
    expect(isNewSupabaseApiKey("sb_publishable_abc123")).toBe(true);
    expect(isNewSupabaseApiKey("sb_secret_xyz789")).toBe(true);
    expect(isNewSupabaseApiKey("eyJhbGciOiJIUzI1NiJ9.payload.sig")).toBe(false);
  });

  it("sets apikey header and strips bearer header for opaque keys", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response("ok", { status: 200 }));

    const wrapped = createSupabaseFetch("sb_publishable_test");
    await wrapped("https://example.supabase.co/functions/v1/test", {
      headers: { Authorization: "Bearer sb_publishable_test" },
    });

    const [, init] = fetchSpy.mock.calls[0]!;
    const headers = init?.headers as Headers;
    expect(headers.get("apikey")).toBe("sb_publishable_test");
    expect(headers.get("Authorization")).toBeNull();
  });

  it("preserves user JWT bearer Authorization header", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response("ok", { status: 200 }));

    const wrapped = createSupabaseFetch("sb_publishable_test");
    await wrapped("https://example.supabase.co/functions/v1/test", {
      headers: { Authorization: "Bearer user.jwt.token" },
    });

    const [, init] = fetchSpy.mock.calls[0]!;
    const headers = init?.headers as Headers;
    expect(headers.get("Authorization")).toBe("Bearer user.jwt.token");
  });

  it("rewrites publicUrl prefix to serverUrl when provided", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response("ok", { status: 200 }));

    const wrapped = createSupabaseFetch("sb_publishable_test", {
      publicUrl: "https://public.supabase.co",
      serverUrl: "http://127.0.0.1:54321",
    });
    await wrapped("https://public.supabase.co/functions/v1/auth-session");

    expect(fetchSpy.mock.calls[0]![0]).toBe("http://127.0.0.1:54321/functions/v1/auth-session");
  });
});
