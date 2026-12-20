import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

const routesDir = path.resolve(process.cwd(), "src/routes");

function collectRouteFiles(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collectRouteFiles(full, out);
    else if (entry.name.endsWith(".tsx")) out.push(full);
  }
  return out;
}

describe("routes layer delegation", () => {
  it("keeps route files delegating to pages/ rather than importing features/ directly", () => {
    const violations: string[] = [];
    for (const file of collectRouteFiles(routesDir)) {
      const content = readFileSync(file, "utf8");
      if (content.includes("@/features/")) {
        violations.push(path.relative(routesDir, file).replace(/\\/g, "/"));
      }
    }
    expect(violations).toEqual([]);
  });
});
