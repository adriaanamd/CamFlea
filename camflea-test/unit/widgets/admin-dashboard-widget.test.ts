import { describe, expect, it } from "vitest";

import { AdminDashboard } from "@/widgets/admin-dashboard";

describe("widgets/admin-dashboard", () => {
  it("exports AdminDashboard component", () => {
    expect(typeof AdminDashboard).toBe("function");
  });
});
