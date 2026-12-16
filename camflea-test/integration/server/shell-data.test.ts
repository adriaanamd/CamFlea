import { describe, expect, it, vi } from "vitest";

const invokeMock = vi.hoisted(() => vi.fn());

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { functions: { invoke: invokeMock } },
}));

import { loadShellData } from "@/app/session/camflea-page-shell";

describe("loadShellData", () => {
  it("uses authoritative role checks from auth-session to show the admin shell", async () => {
    invokeMock.mockResolvedValueOnce({
      data: {
        user: { id: "admin-id", firstName: "Admin", profileImage: null },
        unreadCount: 2,
        isAdmin: true,
        isStaff: true,
        roleCheckFailed: false,
        account: {
          status: "active",
          reason: null,
          restriction_expires_at: null,
          warning_count: 0,
        },
      },
      error: null,
    });

    const shell = await loadShellData();

    expect(shell.isStaff).toBe(true);
    expect(shell.isAdmin).toBe(true);
    expect(shell.unreadCount).toBe(2);
    expect(invokeMock).toHaveBeenCalledWith("auth-session", { method: "GET" });
  });

  it("keeps verified admin access when account status is temporarily unavailable", async () => {
    invokeMock.mockResolvedValueOnce({
      data: {
        user: { id: "admin-id", firstName: "Admin", profileImage: null },
        unreadCount: 0,
        isAdmin: true,
        isStaff: true,
        roleCheckFailed: false,
        account: null,
      },
      error: null,
    });

    const shell = await loadShellData();

    expect(shell.isAdmin).toBe(true);
    expect(shell.accountStatus.status).toBe("active");
  });
});
