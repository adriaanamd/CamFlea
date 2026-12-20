import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  invoke: vi.fn(),
  setMfaToken: vi.fn(),
}));

vi.mock("@/shared/api/transport", () => ({
  invokeFunction: mocks.invoke,
  setCamfleaMfaToken: mocks.setMfaToken,
}));

import { emailMfaApi } from "@/features/email-mfa";

describe("features/email-mfa", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("loads and updates email MFA settings via mfa-email-settings", async () => {
    mocks.invoke.mockResolvedValueOnce({ enabled: false, verified: false, email: "a@b.edu" });
    await emailMfaApi.settings();
    expect(mocks.invoke).toHaveBeenCalledWith("mfa-email-settings");

    mocks.invoke.mockResolvedValueOnce({ enabled: true, verified: false, email: "a@b.edu" });
    await emailMfaApi.setEnabled(true);
    expect(mocks.invoke).toHaveBeenLastCalledWith("mfa-email-settings", {
      method: "POST",
      body: { enabled: true },
    });
  });

  it("requests a challenge and stores verificationToken on verify", async () => {
    mocks.invoke.mockResolvedValueOnce({ challengeId: "c-1", expiresAt: "2099-01-01" });
    await emailMfaApi.sendCode();
    expect(mocks.invoke).toHaveBeenCalledWith("mfa-email-challenge", {
      method: "POST",
      body: {},
    });

    mocks.invoke.mockResolvedValueOnce({
      verificationToken: "tok-999",
      expiresAt: "2099-01-01",
    });
    const res = await emailMfaApi.verifyCode("c-1", "123456");
    expect(res.verificationToken).toBe("tok-999");
    expect(mocks.setMfaToken).toHaveBeenCalledWith("tok-999");
  });
});
