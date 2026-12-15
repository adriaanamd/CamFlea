import { readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

describe("CamFlea accessibility foundation", () => {
  it("defines visible focus and reduced-motion behavior", () => {
    const css = readFileSync(path.resolve(process.cwd(), "src/styles.css"), "utf8");

    expect(css).toMatch(/prefers-reduced-motion/i);
    expect(css).toMatch(/focus-visible/i);
    expect(css).toMatch(/#069210/i);
    expect(css).toMatch(/Fraunces/i);
    expect(css).toMatch(/Epilogue/i);
  });

  it("derives dark-mode accent and secondary foregrounds from program theme tokens", () => {
    const css = readFileSync(path.resolve(process.cwd(), "src/styles.css"), "utf8");

    expect(css).toMatch(/--secondary-foreground:\s*var\(--cf-green-deep\)/);
    expect(css).toMatch(/--accent-foreground:\s*var\(--cf-green-deep\)/);
    expect(css).toMatch(/\.dark \.auth-page \.back-link/);
    expect(css).not.toMatch(/\.browse-page,\s*\.listing-detail-page,\s*\.camflea-form-page,\s*\.camflea-main:has\(\.messages-page\)/);
  });
});
