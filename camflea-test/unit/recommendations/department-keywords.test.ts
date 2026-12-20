import { describe, expect, it } from "vitest";
import {
  departmentKeywordScore,
  isKeywordRelatedToDepartment,
} from "../../../camflea-backend/supabase/functions/_shared/department-keywords";

describe("department keyword matching", () => {
  it("matches strong keywords across all five colleges", () => {
    expect(
      isKeywordRelatedToDepartment("ccs", {
        title: "Arduino Uno Starter Kit",
        description: "Great for BSCS networking labs",
        category: "Gadgets & Electronics",
      }),
    ).toBe(true);
    expect(
      isKeywordRelatedToDepartment("cba", {
        title: "Financial Accounting Textbook",
        description: "Updated CPA taxation edition",
        category: "Books & School Supplies",
      }),
    ).toBe(true);
    expect(
      isKeywordRelatedToDepartment("ceas", {
        title: "LET Reviewer Bundle",
        description: "Pedagogy and lesson plan notes",
        category: "Books & School Supplies",
      }),
    ).toBe(true);
    expect(
      isKeywordRelatedToDepartment("cahs", {
        title: "Littmann Stethoscope",
        description: "Used during nursing duty",
        category: "Other",
      }),
    ).toBe(true);
    expect(
      isKeywordRelatedToDepartment("chtm", {
        title: "Chef Coat & Toque",
        description: "Clean culinary uniform for BSHM",
        category: "Clothes & Accessories",
      }),
    ).toBe(true);
  });

  it("enforces word boundaries to prevent substring false positives", () => {
    // 'ram' must not match 'program' or 'frame'
    expect(
      departmentKeywordScore("ccs", {
        title: "Wooden Picture Frame",
        description: "Great decor for any program event",
        category: "Crafted & Collectibles",
      }),
    ).toBe(0);

    // 'java' must not match 'javanese'
    expect(
      departmentKeywordScore("ccs", {
        title: "Javanese Coffee Beans",
        description: "Freshly roasted souvenir pack",
        category: "Other",
      }),
    ).toBe(0);
  });

  it("scores multi-keyword listings higher than single-keyword listings", () => {
    const single = departmentKeywordScore("ccs", {
      title: "Wireless Mouse",
      description: "Barely used",
      category: "Gadgets & Electronics",
    });
    const multi = departmentKeywordScore("ccs", {
      title: "Mechanical Keyboard & Wireless Mouse",
      description: "Used for Python programming and Linux setup",
      category: "Gadgets & Electronics",
    });
    expect(single).toBeGreaterThan(0);
    expect(multi).toBeGreaterThan(single);
    expect(multi).toBeLessThanOrEqual(1);
  });
});
