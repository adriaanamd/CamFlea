import { beforeEach, describe, expect, it, vi } from "vitest";

const invokeMock = vi.hoisted(() => vi.fn());
vi.mock("@/shared/api/transport", () => ({ invokeFunction: invokeMock }));

import { adminWorkspaceApi } from "@/features/moderate-user";
import { reviewReport } from "@/features/review-reports";

describe("features/moderate-user & features/review-reports", () => {
  beforeEach(() => invokeMock.mockReset());

  it("loads and executes admin workspace actions via admin-workspace", async () => {
    invokeMock.mockResolvedValueOnce({ users: [], listings: [], transactions: [], reports: [] });
    await adminWorkspaceApi.loadWorkspace();
    expect(invokeMock).toHaveBeenCalledWith("admin-workspace");

    invokeMock.mockResolvedValueOnce({ success: true });
    await adminWorkspaceApi.performAction({ action: "warn", userId: "u-1" });
    expect(invokeMock).toHaveBeenLastCalledWith("admin-workspace", {
      method: "POST",
      body: { action: "warn", userId: "u-1" },
    });
  });

  it("posts report review decisions to staff-reports", async () => {
    invokeMock.mockResolvedValueOnce({ ok: true });
    await reviewReport("rep-1", "dismissed");
    expect(invokeMock).toHaveBeenCalledWith("staff-reports", {
      method: "POST",
      body: { id: "rep-1", status: "dismissed" },
    });
  });
});
