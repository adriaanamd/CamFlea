import { describe, expect, it } from "vitest";

import { agreements } from "@/shared/config/agreements";

describe("shared/config/agreements", () => {
  it("exports terms, privacy policy, and rules entries in order", () => {
    expect(agreements.map((entry) => entry.key)).toEqual(["terms", "privacypolicy", "rules"]);
    for (const entry of agreements) {
      expect(entry.title.length).toBeGreaterThan(0);
      expect(entry.lines.length).toBeGreaterThan(0);
    }
  });
});
