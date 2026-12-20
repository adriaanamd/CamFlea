import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import {
  buildOpenApiDocument,
  CAMFLEA_API_ENDPOINTS,
  CAMFLEA_API_TAGS,
} from "@/features/admin-api-docs";

const functionsDir = path.resolve(process.cwd(), "../camflea-backend/supabase/functions");
const srcRoot = path.resolve(process.cwd(), "src");

function collectTsFiles(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collectTsFiles(full, out);
    else if (/\.(ts|tsx)$/.test(entry.name) && !/\.test\.(ts|tsx)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

describe("CamFlea API docs OpenAPI specification", () => {
  it("documents every Supabase Edge Function directory on disk", () => {
    const directories = readdirSync(functionsDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && !entry.name.startsWith("_"))
      .map((entry) => entry.name)
      .sort();

    const documentedFunctions = new Set(
      CAMFLEA_API_ENDPOINTS.filter((ep) => ep.kind === "edge-function").map(
        (ep) => ep.functionName,
      ),
    );

    const missing = directories.filter((dir) => !documentedFunctions.has(dir));
    expect(missing).toEqual([]);
  });

  it("documents every Edge Function invoked from domain API modules across src/", () => {
    const invoked = new Set<string>();
    const pattern = /invokeFunction(?:<[\s\S]*?>)?\(\s*"([a-z0-9-]+)"/g;

    for (const file of collectTsFiles(srcRoot)) {
      const source = readFileSync(file, "utf8");
      for (const match of source.matchAll(pattern)) {
        if (match[1]) invoked.add(match[1]);
      }
    }

    const documented = new Set(CAMFLEA_API_ENDPOINTS.map((ep) => ep.functionName));
    const missing = [...invoked].filter((name) => !documented.has(name));
    expect(invoked.size).toBeGreaterThanOrEqual(20);
    expect(missing).toEqual([]);
  });

  it("generates a valid OpenAPI 3.1.0 document with unique operationIds", () => {
    const doc = buildOpenApiDocument();

    expect(doc.openapi).toBe("3.1.0");
    expect(doc.tags.map((t) => t.name)).toEqual(CAMFLEA_API_TAGS.map((t) => t.name));

    const ids = CAMFLEA_API_ENDPOINTS.map((ep) => ep.id);
    expect(new Set(ids).size).toBe(ids.length);

    const documentedOps = Object.values(doc.paths).reduce(
      (sum, methods) => sum + Object.keys(methods).length,
      0,
    );
    expect(documentedOps).toBe(CAMFLEA_API_ENDPOINTS.length);
  });
});
