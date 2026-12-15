import { describe, expect, it } from "vitest";
import { getProgramTheme } from "@/lib/program-theme";

describe("program theme mapping", () => {
  it.each([
    ["CCS", "ccs"],
    ["BS Information Technology", "ccs"],
    ["CBA", "cba"],
    ["BS Business Administration", "cba"],
    ["CEAS", "ceas"],
    ["Bachelor of Elementary Education", "ceas"],
    ["CAHS", "cahs"],
    ["Bachelor of Science in Nursing", "cahs"],
    ["CHTM", "chtm"],
    ["BS Hospitality Management", "chtm"],
    ["", "default"],
    ["Undeclared", "default"],
  ])("maps %s to %s", (program, expected) => {
    expect(getProgramTheme(program)).toBe(expected);
  });
});
