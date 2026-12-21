import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";

import { checkBackendFunctions } from "./check-backend-architecture.mjs";

function makeTempFunctionsRoot(files) {
  const root = mkdtempSync(path.join(tmpdir(), "camflea-backend-arch-"));
  for (const [rel, content] of Object.entries(files)) {
    const full = path.join(root, rel);
    mkdirSync(path.dirname(full), { recursive: true });
    writeFileSync(full, content, "utf8");
  }
  return root;
}

test("flags circular dependencies", () => {
  const root = makeTempFunctionsRoot({
    "_shared/a.ts": 'import { b } from "./b.ts"; export const a = b;',
    "_shared/b.ts": 'import { a } from "./a.ts"; export const b = a;',
  });
  try {
    const result = checkBackendFunctions(root);
    assert.ok(result.cycles.length > 0);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("flags cross-function imports", () => {
  const root = makeTempFunctionsRoot({
    "alpha/handler.ts": "export const alpha = 1;",
    "alpha/index.ts": 'import { alpha } from "./handler.ts"; Deno.serve(() => new Response(String(alpha)));',
    "beta/handler.ts": 'import { alpha } from "../alpha/handler.ts"; export const beta = alpha;',
    "beta/index.ts": 'import { beta } from "./handler.ts"; Deno.serve(() => new Response(String(beta)));',
  });
  try {
    const result = checkBackendFunctions(root);
    assert.deepEqual(result.crossFunctionImports, [
      "beta/handler.ts -> alpha/handler.ts",
    ]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("flags _shared importing from _domains or functions", () => {
  const root = makeTempFunctionsRoot({
    "_shared/bad.ts": 'import { x } from "../_domains/listings/service.ts"; export const y = x;',
    "_domains/listings/service.ts": "export const x = 1;",
  });
  try {
    const result = checkBackendFunctions(root);
    assert.deepEqual(result.sharedUpwardImports, [
      "_shared/bad.ts -> _domains/listings/service.ts",
    ]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("flags inline logic in entrypoint index.ts when exceeding thin threshold", () => {
  const lines = Array.from({ length: 15 }, (_, i) => `const v${i} = ${i};`).join("\n");
  const root = makeTempFunctionsRoot({
    "demo/index.ts": `${lines}\nDeno.serve(() => new Response("ok"));\n`,
  });
  try {
    const result = checkBackendFunctions(root);
    assert.deepEqual(result.thickEntrypoints, ["demo/index.ts (16 lines)"]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("flags pure domain modules that import supabase-js or read Deno.env", () => {
  const root = makeTempFunctionsRoot({
    "_domains/demo/scoring.ts":
      'import { createClient } from "npm:@supabase/supabase-js@2"; export const s = Deno.env.get("X");',
  });
  try {
    const result = checkBackendFunctions(root);
    assert.equal(result.impureDomainModules.length, 1);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
