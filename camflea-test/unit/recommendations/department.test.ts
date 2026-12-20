import { describe, expect, it } from "vitest";
import {
  normalizeDepartmentCode,
  resolveDepartment,
} from "../../../camflea-backend/supabase/functions/_shared/department";

describe("recommendation department resolution", () => {
  it.each([
    ["CCS", "ccs"],
    ["ccs", "ccs"],
    ["CCS-BSCS", "ccs"],
    ["CCS_BSIT", "ccs"],
    ["BSCS", "ccs"],
    ["BSIT", "ccs"],
    ["BSIS", "ccs"],
    ["BSEMC", "ccs"],
    ["BS Computer Science", "ccs"],
    ["Bachelor of Science in Information Technology", "ccs"],
    ["BS Entertainment and Multimedia Computing", "ccs"],
    ["CBA", "cba"],
    ["BSA", "cba"],
    ["BSBA", "cba"],
    ["BSCA", "cba"],
    ["BSAIS", "cba"],
    ["BS Accountancy", "cba"],
    ["BS Accounting Information System", "cba"],
    ["BS Customs Administration", "cba"],
    ["CAHS", "cahs"],
    ["BSN", "cahs"],
    ["BSM", "cahs"],
    ["Bachelor of Science in Nursing", "cahs"],
    ["BS Midwifery", "cahs"],
    ["CHTM", "chtm"],
    ["BSHM", "chtm"],
    ["BSTM", "chtm"],
    ["BS Hospitality Management", "chtm"],
    ["BS Tourism Management", "chtm"],
    ["CEAS", "ceas"],
    ["BEEd", "ceas"],
    ["BSEd", "ceas"],
    ["BPEd", "ceas"],
    ["BAComm", "ceas"],
    ["ABComm", "ceas"],
    ["Teacher Certificate Program", "ceas"],
    ["TCP", "ceas"],
    ["", null],
    ["   ", null],
    [null, null],
    [undefined, null],
    ["Undeclared", null],
    ["General Studies", null],
    ["ABM", null],
    ["Teacher Act", null],
  ])("resolves %j to %j", (program, expected) => {
    expect(resolveDepartment(program)).toBe(expected);
  });

  it("validates canonical department codes strictly", () => {
    expect(normalizeDepartmentCode(" CCS ")).toBe("ccs");
    expect(normalizeDepartmentCode("chtm")).toBe("chtm");
    expect(normalizeDepartmentCode("default")).toBeNull();
    expect(normalizeDepartmentCode("engineering")).toBeNull();
    expect(normalizeDepartmentCode(null)).toBeNull();
  });
});
