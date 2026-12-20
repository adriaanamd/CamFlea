import { describe, expect, it } from "vitest";

import { AppShell, NavBar, Navigation } from "@/widgets/app-shell";

describe("widgets/app-shell", () => {
  it("exports AppShell, NavBar, and Navigation components", () => {
    expect(typeof AppShell).toBe("function");
    expect(typeof NavBar).toBe("function");
    expect(typeof Navigation).toBe("function");
  });
});
