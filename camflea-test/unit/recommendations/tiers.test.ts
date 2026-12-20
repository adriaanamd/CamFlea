import { describe, expect, it } from "vitest";
import { classifyRecommendationTier } from "../../../camflea-backend/supabase/functions/intelligence-feed/tiers";

describe("recommendation tier classification", () => {
  it("puts all listings in tier 0 when viewer has no recognized department", () => {
    for (const personalized of [false, true]) {
      for (const isPreferenceMatch of [false, true]) {
        expect(
          classifyRecommendationTier({
            hasDepartment: false,
            personalized,
            isDepartmentPosted: true,
            isDepartmentRelated: true,
            isPreferenceMatch,
          }),
        ).toBe(0);
      }
    }
  });

  it("orders cold-start users: dept-posted -> dept-related -> rest", () => {
    expect(
      classifyRecommendationTier({
        hasDepartment: true,
        personalized: false,
        isDepartmentPosted: true,
        isDepartmentRelated: false,
        isPreferenceMatch: false,
      }),
    ).toBe(0);
    // Posted takes precedence when a listing is both posted and related.
    expect(
      classifyRecommendationTier({
        hasDepartment: true,
        personalized: false,
        isDepartmentPosted: true,
        isDepartmentRelated: true,
        isPreferenceMatch: false,
      }),
    ).toBe(0);
    expect(
      classifyRecommendationTier({
        hasDepartment: true,
        personalized: false,
        isDepartmentPosted: false,
        isDepartmentRelated: true,
        isPreferenceMatch: false,
      }),
    ).toBe(1);
    expect(
      classifyRecommendationTier({
        hasDepartment: true,
        personalized: false,
        isDepartmentPosted: false,
        isDepartmentRelated: false,
        isPreferenceMatch: false,
      }),
    ).toBe(2);
  });

  it("orders returning users with preferences across all six tiers", () => {
    const cases: Array<{
      label: string;
      posted: boolean;
      related: boolean;
      pref: boolean;
      expected: number;
    }> = [
      { label: "pref + dept-posted", posted: true, related: false, pref: true, expected: 0 },
      { label: "pref + dept-posted & related", posted: true, related: true, pref: true, expected: 0 },
      { label: "pref + dept-related", posted: false, related: true, pref: true, expected: 1 },
      { label: "non-pref + dept-posted", posted: true, related: false, pref: false, expected: 2 },
      { label: "non-pref + dept-related", posted: false, related: true, pref: false, expected: 3 },
      { label: "pref + other (et al)", posted: false, related: false, pref: true, expected: 4 },
      { label: "non-pref + other (rest)", posted: false, related: false, pref: false, expected: 5 },
    ];

    for (const c of cases) {
      expect(
        classifyRecommendationTier({
          hasDepartment: true,
          personalized: true,
          isDepartmentPosted: c.posted,
          isDepartmentRelated: c.related,
          isPreferenceMatch: c.pref,
        }),
        c.label,
      ).toBe(c.expected);
    }
  });
});
