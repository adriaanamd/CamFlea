export const DEPARTMENT_CODES = ["ccs", "cba", "ceas", "cahs", "chtm"] as const;

export type DepartmentCode = (typeof DEPARTMENT_CODES)[number];

const DEPARTMENT_SET = new Set<string>(DEPARTMENT_CODES);

/** Validates and narrows an arbitrary value to a canonical CamFlea department code. */
export function normalizeDepartmentCode(value: string | null | undefined): DepartmentCode | null {
  const normalized = (value ?? "").trim().toLowerCase();
  return DEPARTMENT_SET.has(normalized) ? (normalized as DepartmentCode) : null;
}

/**
 * Maps a student's stored `program` value to its canonical department code.
 * Keeps parity with `camflea-frontend/src/lib/program-theme.ts` and the SQL
 * `public.marketplace_department_code(TEXT)` helper.
 */
export function resolveDepartment(program: string | null | undefined): DepartmentCode | null {
  const value = (program ?? "").trim().toUpperCase();
  if (!value) return null;

  const prefixCode = value.match(/^(CCS|CBA|CEAS|CAHS|CHTM)(?:\b|[-_])/i)?.[1];
  if (prefixCode) return prefixCode.toLowerCase() as DepartmentCode;

  if (
    /COMPUTER SCIENCE|INFORMATION TECHNOLOGY|INFORMATION SYSTEMS|ENTERTAINMENT AND MULTIMEDIA COMPUTING|\b(BSCS|BSIT|BSIS|BSEMC)\b/
      .test(
        value,
      )
  ) {
    return "ccs";
  }
  if (
    /ACCOUNTANCY|BUSINESS ADMINISTRATION|CUSTOMS ADMINISTRATION|ACCOUNTING INFORMATION SYSTEM|\b(BSA|BSBA|BSCA|BSAIS)\b/
      .test(
        value,
      )
  ) {
    return "cba";
  }
  if (/\b(NURSING|MIDWIFERY|BSN|BSM)\b/.test(value)) {
    return "cahs";
  }
  if (/HOSPITALITY MANAGEMENT|TOURISM MANAGEMENT|\b(BSHM|BSTM)\b/.test(value)) {
    return "chtm";
  }
  if (
    /COMMUNICATION|EDUCATION|PHYSICAL EDUCATION|TEACHER CERTIFICATE|\b(BEED|BSED|BPED|BACOMM|ABCOMM|TCP)\b/
      .test(
        value,
      )
  ) {
    return "ceas";
  }

  return null;
}
