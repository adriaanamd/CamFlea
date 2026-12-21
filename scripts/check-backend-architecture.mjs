import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const THIN_ENTRYPOINT_MAX_LINES = 10;

// Pure domain modules must remain free of Supabase SDK and Deno.env coupling.
const PURE_DOMAIN_FILE_PATTERN =
  /(?:^|\/)(?:scoring|tiers|preferences|department-relevance|rank-feed|validation|rules|guide|types)\.ts$/;

// Baseline violations drained phase-by-phase during backend refactoring.
export const LEGACY_CROSS_FUNCTION_EXCEPTIONS = new Set([
  "listings-list/handler.ts -> intelligence-feed/handler.ts",
]);

export const LEGACY_THICK_ENTRYPOINT_EXCEPTIONS = new Set([
  "feedback/index.ts",
  "help-answer/index.ts",
  "listings-manage/index.ts",
  "messages-list/index.ts",
  "messages-mark-read/index.ts",
  "profiles-update/index.ts",
]);

function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
}

function collectTsFiles(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collectTsFiles(full, out);
    else if (entry.name.endsWith(".ts") && !entry.name.endsWith(".test.ts")) {
      out.push(full);
    }
  }
  return out;
}

function resolveRelativeImport(root, fromFile, specifier) {
  if (!specifier.startsWith(".")) return null;
  const candidate = path.resolve(path.dirname(fromFile), specifier);
  for (const option of [candidate, `${candidate}.ts`, path.join(candidate, "index.ts")]) {
    if (existsSync(option) && statSync(option).isFile()) {
      return path.relative(root, option).replace(/\\/g, "/");
    }
  }
  return null;
}

function findCycles(graph) {
  const visiting = new Set();
  const visited = new Set();
  const cycles = [];

  function dfs(node, stack) {
    visiting.add(node);
    stack.push(node);
    for (const dep of graph[node] ?? []) {
      if (visiting.has(dep)) {
        cycles.push(stack.slice(stack.indexOf(dep)).concat(dep).join(" -> "));
      } else if (!visited.has(dep) && dep in graph) {
        dfs(dep, stack);
      }
    }
    stack.pop();
    visiting.delete(node);
    visited.add(node);
  }

  for (const node of Object.keys(graph).sort()) {
    if (!visited.has(node)) dfs(node, []);
  }
  return [...new Set(cycles)].sort();
}

function topSegment(relPath) {
  return relPath.split("/")[0] ?? "";
}

export function checkBackendFunctions(functionsRoot, options = {}) {
  const allowLegacy = options.allowLegacy === true;
  const files = collectTsFiles(functionsRoot);
  const graph = {};
  const crossFunctionImports = [];
  const sharedUpwardImports = [];
  const domainUpwardImports = [];
  const thickEntrypoints = [];
  const impureDomainModules = [];

  const importPattern = /(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?["']([^"']+)["']/g;

  for (const file of files) {
    const rel = path.relative(functionsRoot, file).replace(/\\/g, "/");
    const raw = readFileSync(file, "utf8");
    const source = stripComments(raw);
    const deps = new Set();
    const fromTop = topSegment(rel);

    for (const match of source.matchAll(importPattern)) {
      const specifier = match[1];
      if (!specifier) continue;
      const target = resolveRelativeImport(functionsRoot, file, specifier);
      if (!target || target === rel) continue;
      deps.add(target);
      const toTop = topSegment(target);

      if (fromTop === "_shared" && toTop !== "_shared") {
        sharedUpwardImports.push(`${rel} -> ${target}`);
      } else if (fromTop === "_domains" && !toTop.startsWith("_")) {
        domainUpwardImports.push(`${rel} -> ${target}`);
      } else if (!fromTop.startsWith("_") && !toTop.startsWith("_") && fromTop !== toTop) {
        const edge = `${rel} -> ${target}`;
        if (!allowLegacy || !LEGACY_CROSS_FUNCTION_EXCEPTIONS.has(edge)) {
          crossFunctionImports.push(edge);
        }
      }
    }

    graph[rel] = [...deps];

    if (!fromTop.startsWith("_") && rel.endsWith("/index.ts")) {
      const lineCount = raw.split(/\r?\n/).filter((line) => line.length > 0).length;
      if (
        lineCount > THIN_ENTRYPOINT_MAX_LINES &&
        (!allowLegacy || !LEGACY_THICK_ENTRYPOINT_EXCEPTIONS.has(rel))
      ) {
        thickEntrypoints.push(`${rel} (${lineCount} lines)`);
      }
    }

    if (fromTop === "_domains" && PURE_DOMAIN_FILE_PATTERN.test(rel)) {
      if (/@supabase\/supabase-js/.test(source) || /\bDeno\.env\b/.test(source)) {
        impureDomainModules.push(rel);
      }
    }
  }

  return {
    fileCount: files.length,
    cycles: findCycles(graph),
    crossFunctionImports: [...new Set(crossFunctionImports)].sort(),
    sharedUpwardImports: [...new Set(sharedUpwardImports)].sort(),
    domainUpwardImports: [...new Set(domainUpwardImports)].sort(),
    thickEntrypoints: [...new Set(thickEntrypoints)].sort(),
    impureDomainModules: [...new Set(impureDomainModules)].sort(),
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const functionsRoot = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "..",
    "camflea-backend",
    "supabase",
    "functions",
  );
  const result = checkBackendFunctions(functionsRoot, { allowLegacy: true });
  let failed = false;

  const checks = [
    ["Circular dependencies", result.cycles],
    ["Cross-function imports", result.crossFunctionImports],
    ["_shared upward imports", result.sharedUpwardImports],
    ["_domains upward imports", result.domainUpwardImports],
    ["Thick Edge Function entrypoints", result.thickEntrypoints],
    ["Impure domain modules", result.impureDomainModules],
  ];

  for (const [label, items] of checks) {
    if (items.length) {
      console.error(`${label}:`);
      for (const item of items) console.error(`  ${item}`);
      failed = true;
    }
  }

  if (!failed) {
    console.log(`Backend architecture check passed (${result.fileCount} files scanned).`);
  } else {
    process.exitCode = 1;
  }
}
