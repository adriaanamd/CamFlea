import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

const srcRoot = path.resolve(process.cwd(), "src");

function collectTsxFiles(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collectTsxFiles(full, out);
    else if (entry.name.endsWith(".tsx")) out.push(full);
  }
  return out;
}

describe("no direct Supabase DB/RPC/storage queries in TSX", () => {
  it("keeps database, storage, and RPC queries out of React component files", () => {
    const files = collectTsxFiles(srcRoot);
    const forbidden = /\bsupabase\s*\.\s*(from|rpc|storage)\b/;
    const violations: string[] = [];

    for (const file of files) {
      const content = readFileSync(file, "utf8");
      if (forbidden.test(content)) {
        violations.push(path.relative(srcRoot, file).replace(/\\/g, "/"));
      }
    }

    expect(violations).toEqual([]);
  });
});
