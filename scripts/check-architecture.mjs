import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const LAYER_RANK = {
  shared: 0,
  entities: 1,
  features: 2,
  widgets: 3,
  pages: 4,
  routes: 5,
  app: 5,
};

// Framework-generated cycle allowed by TanStack Router.
export const ALLOWED_CYCLES = new Set([
  "router.tsx -> routeTree.gen.ts -> router.tsx",
  "routeTree.gen.ts -> router.tsx -> routeTree.gen.ts",
]);

// Temporary baseline exceptions drained phase-by-phase during migration.
export const LEGACY_UPWARD_EXCEPTIONS = new Set([
  "features/auth/use-marketplace-screen.ts -> app/marketplace-data/marketplace-data-context.tsx",
]);

export const LEGACY_CROSS_SLICE_EXCEPTIONS = new Set([
  "features/admin/listings/admin-item-management.tsx -> features/listings/format-listing-price.ts",
  "features/admin/listings/admin-listing-preview.tsx -> features/listings/format-listing-price.ts",
  "features/admin/transactions/admin-transactions.tsx -> features/listings/format-listing-price.ts",
  "features/auth/signup-agreements.tsx -> features/legal/agreements.ts",
  "features/browse/catalog/browse-page.tsx -> features/listings/listing-card.tsx",
  "features/browse/landing/landing-hero.tsx -> features/listings/format-listing-price.ts",
  "features/browse/landing/landing-product-card.tsx -> features/listings/format-listing-price.ts",
  "features/browse/landing/landing-quick-view.tsx -> features/listings/format-listing-price.ts",
  "features/notifications/notifications-page.tsx -> features/auth/mfa-screen.tsx",
  "features/notifications/notifications-page.tsx -> features/auth/use-marketplace-screen.ts",
  "features/profiles/profile-page.tsx -> features/auth/mfa-auth.tsx",
  "features/profiles/profile-page.tsx -> features/auth/mfa-screen.tsx",
  "features/profiles/profile-page.tsx -> features/auth/use-marketplace-screen.ts",
  "features/profiles/profile-page.tsx -> features/listings/owned-listings.tsx",
  "features/profiles/public-student-profile.tsx -> features/listings/listing-card.tsx",
  "features/transactions/transactions-page.tsx -> features/auth/mfa-screen.tsx",
  "features/transactions/transactions-page.tsx -> features/auth/use-marketplace-screen.ts",
]);

function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
}

function collectFiles(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collectFiles(full, out);
    else if (/\.(ts|tsx)$/.test(entry.name) && !/\.test\.(ts|tsx)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

function resolveImport(srcRoot, fromFile, specifier) {
  let base;
  if (specifier.startsWith("@/")) base = path.join(srcRoot, specifier.slice(2));
  else if (specifier.startsWith(".")) base = path.resolve(path.dirname(fromFile), specifier);
  else return null;

  for (const candidate of [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    path.join(base, "index.ts"),
    path.join(base, "index.tsx"),
  ]) {
    if (existsSync(candidate) && statSync(candidate).isFile()) {
      return path.relative(srcRoot, candidate).replace(/\\/g, "/");
    }
  }
  return null;
}

export function buildImportGraph(srcRoot) {
  const importPattern = /(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?["']([^"']+)["']/g;
  const graph = {};

  for (const file of collectFiles(srcRoot)) {
    const rel = path.relative(srcRoot, file).replace(/\\/g, "/");
    const source = stripComments(readFileSync(file, "utf8"));
    const deps = new Set();
    for (const match of source.matchAll(importPattern)) {
      const specifier = match[1];
      if (!specifier) continue;
      const target = resolveImport(srcRoot, file, specifier);
      if (target && target !== rel) deps.add(target);
    }
    graph[rel] = [...deps];
  }

  return graph;
}

function parseLayer(relPath) {
  const parts = relPath.split("/");
  const layer = parts[0];
  if (!layer || !(layer in LAYER_RANK)) return null;
  const slice = parts.length >= 3 && layer !== "app" && layer !== "routes" ? parts[1] : null;
  return { layer, slice };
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
        const cycle = stack.slice(stack.indexOf(dep)).concat(dep).join(" -> ");
        cycles.push(cycle);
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

export function checkFsdGraph(srcRoot, graphOverride) {
  const graph = graphOverride ?? buildImportGraph(srcRoot);
  const upward = [];
  const crossSlice = [];

  for (const [fromRel, deps] of Object.entries(graph)) {
    const fromInfo = parseLayer(fromRel);
    if (!fromInfo) continue;

    for (const toRel of deps) {
      const toInfo = parseLayer(toRel);
      if (!toInfo) continue;
      const fromRank = LAYER_RANK[fromInfo.layer];
      const toRank = LAYER_RANK[toInfo.layer];

      if (toRank > fromRank) {
        upward.push(`${fromRel} -> ${toRel}`);
      } else if (
        fromInfo.layer === toInfo.layer &&
        fromInfo.layer !== "shared" &&
        fromInfo.slice &&
        toInfo.slice &&
        fromInfo.slice !== toInfo.slice
      ) {
        crossSlice.push(`${fromRel} -> ${toRel}`);
      }
    }
  }

  const cycles = findCycles(graph);

  return {
    unexpectedUpward: [...new Set(upward)].sort().filter((edge) => !LEGACY_UPWARD_EXCEPTIONS.has(edge)),
    unexpectedCrossSlice: [...new Set(crossSlice)]
      .sort()
      .filter((edge) => !LEGACY_CROSS_SLICE_EXCEPTIONS.has(edge)),
    unexpectedCycles: cycles.filter((cycle) => !ALLOWED_CYCLES.has(cycle)),
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const srcRoot = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "..",
    "camflea-frontend",
    "src",
  );
  const result = checkFsdGraph(srcRoot);
  let failed = false;

  if (result.unexpectedUpward.length) {
    console.error("Unexpected upward FSD imports:");
    for (const edge of result.unexpectedUpward) console.error(`  ${edge}`);
    failed = true;
  }
  if (result.unexpectedCrossSlice.length) {
    console.error("Unexpected same-layer cross-slice imports:");
    for (const edge of result.unexpectedCrossSlice) console.error(`  ${edge}`);
    failed = true;
  }
  if (result.unexpectedCycles.length) {
    console.error("Unexpected circular dependencies:");
    for (const cycle of result.unexpectedCycles) console.error(`  ${cycle}`);
    failed = true;
  }

  if (failed) process.exitCode = 1;
}
