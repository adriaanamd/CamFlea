import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

const srcRoot = path.resolve(process.cwd(), "src");

const LAYER_RANK: Record<string, number> = {
  shared: 0,
  entities: 1,
  features: 2,
  widgets: 3,
  pages: 4,
  routes: 5,
  app: 5,
};

function collectFiles(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collectFiles(full, out);
    else if (/\.(ts|tsx)$/.test(entry.name) && !/\.test\.(ts|tsx)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

function resolveImport(fromFile: string, specifier: string): string | null {
  let base: string;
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

function parseLayer(relPath: string): { layer: string; slice: string | null } | null {
  const parts = relPath.split("/");
  const layer = parts[0];
  if (!layer || !(layer in LAYER_RANK)) return null;
  const slice = parts.length >= 3 && layer !== "app" && layer !== "routes" ? (parts[1] ?? null) : null;
  return { layer, slice };
}

function findFsdViolations() {
  const importPattern = /(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?["']([^"']+)["']/g;
  const upward: string[] = [];
  const crossSlice: string[] = [];

  for (const file of collectFiles(srcRoot)) {
    const fromRel = path.relative(srcRoot, file).replace(/\\/g, "/");
    const fromInfo = parseLayer(fromRel);
    if (!fromInfo) continue;

    const source = readFileSync(file, "utf8");
    for (const match of source.matchAll(importPattern)) {
      const specifier = match[1];
      if (!specifier) continue;
      const toRel = resolveImport(file, specifier);
      if (!toRel) continue;
      const toInfo = parseLayer(toRel);
      if (!toInfo) continue;

      const fromRank = LAYER_RANK[fromInfo.layer]!;
      const toRank = LAYER_RANK[toInfo.layer]!;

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

  return { upward: upward.sort(), crossSlice: crossSlice.sort() };
}

// Temporary baseline exceptions being eliminated phase-by-phase during migration.
const TEMP_LEGACY_UPWARD_EXCEPTIONS = new Set<string>([
  "features/auth/use-marketplace-screen.ts -> app/marketplace-data/marketplace-data-context.tsx",
]);

const TEMP_LEGACY_CROSS_SLICE_EXCEPTIONS = new Set<string>([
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

describe("FSD architectural boundaries", () => {
  it("prevents new upward layer imports", () => {
    const { upward } = findFsdViolations();
    const unexpected = upward.filter((edge) => !TEMP_LEGACY_UPWARD_EXCEPTIONS.has(edge));
    expect(unexpected).toEqual([]);
  });

  it("prevents new same-layer cross-slice imports", () => {
    const { crossSlice } = findFsdViolations();
    const unexpected = crossSlice.filter((edge) => !TEMP_LEGACY_CROSS_SLICE_EXCEPTIONS.has(edge));
    expect(unexpected).toEqual([]);
  });
});
