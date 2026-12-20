import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const invokeMock = vi.hoisted(() => vi.fn());

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { functions: { invoke: invokeMock } },
}));

import {
  getCamfleaMfaToken,
  invokeFunction,
  setCamfleaMfaToken,
} from "@/shared/api/transport";

describe("shared/api/transport", () => {
  beforeEach(() => {
    invokeMock.mockReset();
    setCamfleaMfaToken(null);
  });

  afterEach(() => {
    setCamfleaMfaToken(null);
    vi.unstubAllGlobals();
  });

  it("serializes GET searchParams without sending a body", async () => {
    invokeMock.mockResolvedValueOnce({ data: [], error: null });
    await invokeFunction("intelligence-feed", { searchParams: { scope: "browse" } });
    expect(invokeMock).toHaveBeenCalledWith("intelligence-feed?scope=browse", { method: "GET" });
  });

  it("forwards JSON and FormData bodies on POST requests", async () => {
    invokeMock.mockResolvedValueOnce({ data: { ok: true }, error: null });
    await invokeFunction("listings-manage", { method: "POST", body: { id: "1", action: "remove" } });
    expect(invokeMock).toHaveBeenCalledWith("listings-manage", {
      method: "POST",
      body: { id: "1", action: "remove" },
    });

    const form = new FormData();
    form.set("reason", "spam");
    invokeMock.mockResolvedValueOnce({ data: { ok: true }, error: null });
    await invokeFunction("reports-submit", { method: "POST", body: form });
    expect(invokeMock).toHaveBeenCalledWith("reports-submit", {
      method: "POST",
      body: form,
    });
  });

  it("attaches x-camflea-mfa-token in browser environments and clears it on reset", async () => {
    setCamfleaMfaToken("mfa-token-123");
    expect(getCamfleaMfaToken()).toBe("mfa-token-123");

    invokeMock.mockResolvedValueOnce({ data: { ok: true }, error: null });
    await invokeFunction("auth-session");
    expect(invokeMock).toHaveBeenCalledWith("auth-session", {
      method: "GET",
      headers: { "x-camflea-mfa-token": "mfa-token-123" },
    });

    setCamfleaMfaToken(null);
    expect(getCamfleaMfaToken()).toBeNull();
  });

  it("ignores module-level MFA token during SSR (when window is undefined)", async () => {
    setCamfleaMfaToken("browser-only-token");
    vi.stubGlobal("window", undefined);

    expect(getCamfleaMfaToken()).toBeNull();
    setCamfleaMfaToken("server-leak-attempt");

    invokeMock.mockResolvedValueOnce({ data: { ok: true }, error: null });
    await invokeFunction("auth-session");
    expect(invokeMock).toHaveBeenCalledWith("auth-session", { method: "GET" });
  });

  it("extracts JSON error payload message and falls back gracefully", async () => {
    invokeMock.mockResolvedValueOnce({
      data: null,
      error: {
        message: "non-2xx",
        context: { json: () => Promise.resolve({ error: "Access denied." }) },
      },
    });
    await expect(invokeFunction("staff-reports")).rejects.toThrow("Access denied.");

    invokeMock.mockResolvedValueOnce({
      data: null,
      error: { message: "Network failure", context: {} },
    });
    await expect(invokeFunction("auth-session")).rejects.toThrow("Network failure");
  });
});
