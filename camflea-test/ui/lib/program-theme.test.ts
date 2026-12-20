import { describe, expect, it } from "vitest";
import { getProgramTheme } from "@/lib/program-theme";

describe("program theme mapping", () => {
  it.each([
    ["CCS", "ccs"],
    ["BSCS", "ccs"],
    ["BSIT", "ccs"],
    ["BSIS", "ccs"],
    ["BSEMC", "ccs"],
    ["BS Information Technology", "ccs"],
    ["CBA", "cba"],
    ["BSA", "cba"],
    ["BSBA", "cba"],
    ["BSCA", "cba"],
    ["BSAIS", "cba"],
    ["BS Business Administration", "cba"],
    ["CEAS", "ceas"],
    ["BEEd", "ceas"],
    ["BSEd", "ceas"],
    ["BPEd", "ceas"],
    ["BAComm", "ceas"],
    ["Bachelor of Elementary Education", "ceas"],
    ["CAHS", "cahs"],
    ["BSN", "cahs"],
    ["BSM", "cahs"],
    ["Bachelor of Science in Nursing", "cahs"],
    ["CHTM", "chtm"],
    ["BSHM", "chtm"],
    ["BSTM", "chtm"],
    ["BS Hospitality Management", "chtm"],
    ["", "default"],
    ["Undeclared", "default"],
    ["ABM", "default"],
  ])("maps %s to %s", (program, expected) => {
    expect(getProgramTheme(program)).toBe(expected);
  });
});
