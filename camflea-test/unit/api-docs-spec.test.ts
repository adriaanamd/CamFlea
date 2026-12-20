import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import {
  buildOpenApiDocument,
  CAMFLEA_API_ENDPOINTS,
  CAMFLEA_API_TAGS,
} from "@/features/admin-api-docs/api-docs-spec";

const functionsDir = path.resolve(process.cwd(), "../camflea-backend/supabase/functions");
const camfleaApiPath = path.resolve(process.cwd(), "src/lib/camflea-api.ts");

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

  it("documents every Edge Function invoked from camflea-api.ts", () => {
    const source = readFileSync(camfleaApiPath, "utf8");
    const invoked = new Set<string>();
    const pattern = /invokeFunction(?:<[\s\S]*?>)?\(\s*"([a-z0-9-]+)"/g;
    for (const match of source.matchAll(pattern)) {
      if (match[1]) invoked.add(match[1]);
    }

    const documented = new Set(CAMFLEA_API_ENDPOINTS.map((ep) => ep.functionName));
    const missing = [...invoked].filter((name) => !documented.has(name));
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
