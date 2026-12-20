import { describe, expect, it } from "vitest";

import { cn } from "@/shared/lib/utils";
import { toClientError } from "@/shared/lib/errors";
import { getProgramTheme } from "@/shared/lib/program-theme";
import { shortDate } from "@/shared/lib/date";

describe("shared/lib utilities", () => {
  it("merges conditional class names cleanly", () => {
    expect(cn("px-2 py-1", "px-4")).toBe("py-1 px-4");
  });

  it("maps known errors to safe client error messages", () => {
    expect(toClientError(new Error("Invalid login credentials")).code).toBe("AUTH_INVALID");
    expect(toClientError(new Error("permission denied")).code).toBe("NOT_ALLOWED");
    expect(toClientError(new Error("duplicate key")).code).toBe("ALREADY_EXISTS");
    expect(toClientError(new Error("mystery")).code).toBe("UNKNOWN");
  });

  it("maps academic programs to department themes", () => {
    expect(getProgramTheme("BSCS")).toBe("ccs");
    expect(getProgramTheme("BSA")).toBe("cba");
    expect(getProgramTheme("BSN")).toBe("cahs");
    expect(getProgramTheme("BSHM")).toBe("chtm");
    expect(getProgramTheme("BSED")).toBe("ceas");
    expect(getProgramTheme(null)).toBe("default");
  });

  it("formats ISO dates into short display strings", () => {
    expect(shortDate("2026-01-15T12:00:00.000Z")).toBe("Jan 15");
  });
});
