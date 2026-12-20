export type ProgramTheme = "default" | "ccs" | "cba" | "ceas" | "cahs" | "chtm";

/** Maps the stored program/department value to the legacy department palette. */
export function getProgramTheme(program: string | null | undefined): ProgramTheme {
  const value = (program ?? "").trim().toUpperCase();
  if (!value) return "default";

  const departmentCode = value.match(/^(CCS|CBA|CEAS|CAHS|CHTM)(?:\b|[-_])/i)?.[1];
  if (departmentCode) return departmentCode.toLowerCase() as Exclude<ProgramTheme, "default">;

  if (
    /COMPUTER SCIENCE|INFORMATION TECHNOLOGY|INFORMATION SYSTEMS|ENTERTAINMENT AND MULTIMEDIA COMPUTING|\b(BSCS|BSIT|BSIS|BSEMC)\b/.test(
      value,
    )
  ) {
    return "ccs";
  }
  if (
    /ACCOUNTANCY|BUSINESS ADMINISTRATION|CUSTOMS ADMINISTRATION|ACCOUNTING INFORMATION SYSTEM|\b(BSA|BSBA|BSCA|BSAIS)\b/.test(
      value,
    )
  ) {
    return "cba";
  }
  if (/\b(NURSING|MIDWIFERY|BSN|BSM)\b/.test(value)) return "cahs";
  if (/HOSPITALITY MANAGEMENT|TOURISM MANAGEMENT|\b(BSHM|BSTM)\b/.test(value)) return "chtm";
  if (
    /COMMUNICATION|EDUCATION|PHYSICAL EDUCATION|TEACHER CERTIFICATE|\b(BEED|BSED|BPED|BACOMM|ABCOMM|TCP)\b/.test(
      value,
    )
  ) {
    return "ceas";
  }

  return "default";
}
