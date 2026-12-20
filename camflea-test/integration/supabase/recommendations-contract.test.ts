import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";
import { getProgramTheme } from "@/lib/program-theme";
import { resolveDepartment } from "../../../camflea-backend/supabase/functions/_shared/department";

const migrationPath = path.resolve(
  process.cwd(),
  "../camflea-backend/supabase/migrations/20261220140000_department_weighted_recommendations.sql",
);

function readMigration() {
  return readFileSync(migrationPath, "utf8");
}

describe("department-weighted recommendations migration contract", () => {
  it("defines marketplace_department_code and extends marketplace_intelligence_signals", () => {
    expect(existsSync(migrationPath)).toBe(true);
    const sql = readMigration();
    expect(sql).toMatch(/CREATE OR REPLACE FUNCTION public\.marketplace_department_code/i);
    expect(sql).toMatch(/CREATE OR REPLACE FUNCTION public\.marketplace_intelligence_signals/i);
    expect(sql).toMatch(/SECURITY DEFINER/i);
    expect(sql).toMatch(/SET search_path = pg_catalog, public/i);
  });

  it("exposes backward-compatible and department signal keys", () => {
    const sql = readMigration();
    for (const key of [
      "'interactions'",
      "'collaborative'",
      "'community'",
      "'viewer_department'",
      "'seller_departments'",
      "'department_listings'",
      "'department_categories'",
    ]) {
      expect(sql).toContain(key);
    }
  });

  it("guards anonymous callers and includes valid GROUP BY clauses", () => {
    const sql = readMigration();
    expect(sql).toMatch(/WHERE auth\.uid\(\) IS NOT NULL/i);
    expect(sql).toMatch(/GROUP BY tx\.category, vd\.department/i);
    expect(sql).toMatch(/raw\.dept_peer_count >= 2/i);
    expect(sql).toMatch(
      /REVOKE ALL ON FUNCTION public\.marketplace_department_code\(TEXT\) FROM PUBLIC, anon, authenticated/i,
    );
    expect(sql).toMatch(
      /REVOKE ALL ON FUNCTION public\.marketplace_intelligence_signals\(\) FROM PUBLIC, anon, authenticated/i,
    );
    expect(sql).toMatch(/COMMIT;/i);
  });

  it("keeps frontend program-theme and backend resolveDepartment in parity", () => {
    const samples = [
      "CCS",
      "BSCS",
      "BSIT",
      "BS Information Systems",
      "CBA",
      "BSA",
      "BSBA",
      "BS Accounting Information System",
      "CAHS",
      "BSN",
      "BS Midwifery",
      "CHTM",
      "BSHM",
      "BS Tourism Management",
      "CEAS",
      "BEEd",
      "BSEd",
      "BAComm",
      "Teacher Certificate Program",
      "ABM",
      "Undeclared",
      "",
    ];
    for (const sample of samples) {
      const theme = getProgramTheme(sample);
      expect(resolveDepartment(sample)).toBe(theme === "default" ? null : theme);
    }
  });
});
