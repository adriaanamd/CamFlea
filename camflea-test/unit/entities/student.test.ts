import { beforeEach, describe, expect, it, vi } from "vitest";

const invokeMock = vi.hoisted(() => vi.fn());

vi.mock("@/shared/api/transport", () => ({
  invokeFunction: invokeMock,
}));

import {
  canUseMarketplace,
  effectiveAccountStatus,
  formatStudentName,
  studentApi,
} from "@/entities/student";

describe("entities/student", () => {
  beforeEach(() => {
    invokeMock.mockReset();
  });

  it("evaluates effective account status and marketplace eligibility", () => {
    const past = "2020-01-01T00:00:00.000Z";
    const future = "2099-01-01T00:00:00.000Z";
    expect(effectiveAccountStatus("restricted", past)).toBe("active");
    expect(effectiveAccountStatus("restricted", future)).toBe("restricted");
    expect(effectiveAccountStatus("banned", past)).toBe("banned");
    expect(canUseMarketplace("active")).toBe(true);
    expect(canUseMarketplace("restricted")).toBe(false);
  });

  it("formats student profile names with Campus student fallback", () => {
    expect(formatStudentName(null)).toBe("Campus student");
    expect(formatStudentName({ first_name: "Ana", last_name: "Cruz" })).toBe("Ana Cruz");
    expect(formatStudentName({ first_name: "", last_name: "" })).toBe("Campus student");
  });

  it("routes read calls to auth-session, profiles-lookup, and profiles-public-get", async () => {
    invokeMock.mockResolvedValueOnce({ user: null });
    await studentApi.session();
    expect(invokeMock).toHaveBeenCalledWith("auth-session");

    expect(await studentApi.profileNames([])).toEqual({});
    expect(invokeMock).toHaveBeenCalledTimes(1);

    invokeMock.mockResolvedValueOnce({ "u-1": "Ana Cruz" });
    await studentApi.profileNames(["u-1"]);
    expect(invokeMock).toHaveBeenLastCalledWith("profiles-lookup", {
      method: "POST",
      body: { ids: ["u-1"] },
    });

    invokeMock.mockResolvedValueOnce({ profile: null, listings: [] });
    await studentApi.publicStudentProfile("u-1");
    expect(invokeMock).toHaveBeenLastCalledWith("profiles-public-get", {
      searchParams: { id: "u-1" },
    });
  });
});
