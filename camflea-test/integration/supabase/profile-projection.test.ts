import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const sourceRoot = path.resolve(process.cwd(), "src");

function componentFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const name = path.join(directory, entry.name);
    return entry.isDirectory()
      ? componentFiles(name)
      : name.endsWith(".tsx")
        ? [name]
        : [];
  });
}

describe("student profile access", () => {
  it("does not query student profiles directly from any component", () => {
    for (const file of componentFiles(sourceRoot)) {
      const source = readFileSync(file, "utf8");
      expect(source, file).not.toMatch(/\.from\(["']student_profiles["']\)/);
    }
  });
});
