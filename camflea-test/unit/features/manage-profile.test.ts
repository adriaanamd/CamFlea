import { beforeEach, describe, expect, it, vi } from "vitest";

const invokeMock = vi.hoisted(() => vi.fn());
vi.mock("@/shared/api/transport", () => ({ invokeFunction: invokeMock }));

import { updateOwnProfile } from "@/features/manage-profile";

describe("features/manage-profile", () => {
  beforeEach(() => invokeMock.mockReset());

  it("posts FormData to profiles-update Edge Function", async () => {
    const form = new FormData();
    form.set("firstName", "Ana");
    invokeMock.mockResolvedValueOnce({ ok: true });
    await updateOwnProfile(form);
    expect(invokeMock).toHaveBeenCalledWith("profiles-update", {
      method: "POST",
      body: form,
    });
  });
});
