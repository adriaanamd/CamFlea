import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  signInWithPassword: vi.fn(),
  signUp: vi.fn(),
  signOut: vi.fn(),
  getSession: vi.fn(),
  getUser: vi.fn(),
  updateUser: vi.fn(),
  resetPasswordForEmail: vi.fn(),
  onAuthStateChange: vi.fn(),
  setMfaToken: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      signInWithPassword: mocks.signInWithPassword,
      signUp: mocks.signUp,
      signOut: mocks.signOut,
      getSession: mocks.getSession,
      getUser: mocks.getUser,
      updateUser: mocks.updateUser,
      resetPasswordForEmail: mocks.resetPasswordForEmail,
      onAuthStateChange: mocks.onAuthStateChange,
    },
  },
}));

vi.mock("@/shared/api/transport", () => ({
  setCamfleaMfaToken: mocks.setMfaToken,
}));

import { authApi, authInputSchema, currentUserId } from "@/features/authentication";

describe("features/authentication", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("clears the browser MFA token on signOut", async () => {
    mocks.signOut.mockResolvedValueOnce({ error: null });
    await authApi.signOut();
    expect(mocks.setMfaToken).toHaveBeenCalledWith(null);
    expect(mocks.signOut).toHaveBeenCalledTimes(1);
  });

  it("returns currentUserId from active session", async () => {
    mocks.getSession.mockResolvedValueOnce({ data: { session: { user: { id: "u-42" } } } });
    expect(await currentUserId()).toBe("u-42");

    mocks.getSession.mockResolvedValueOnce({ data: { session: null } });
    expect(await currentUserId()).toBeNull();
  });

  it("validates campus signup emails", () => {
    const valid = authInputSchema.signup.safeParse({
      email: "202312345@gordoncollege.edu.ph",
      password: "Password123!",
      firstName: "Ana",
      lastName: "Cruz",
    });
    expect(valid.success).toBe(true);

    const invalid = authInputSchema.signup.safeParse({
      email: "user@gmail.com",
      password: "Password123!",
      firstName: "Ana",
      lastName: "Cruz",
    });
    expect(invalid.success).toBe(false);
  });
});
