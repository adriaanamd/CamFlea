import type { RecommendationTier } from "./types.ts";

/**
 * Assigns a strict priority tier (lower sorts first).
 *
 * New user (no preferences, known department):
 *   0 = Dept-posted
 *   1 = Dept-related
 *   2 = Rest
 *
 * Returning user (has preferences, known department):
 *   0 = Preferences -> Dept-posted
 *   1 = Preferences -> Dept-related
 *   2 = Non-preferences -> Dept-posted
 *   3 = Non-preferences -> Dept-related
 *   4 = Preferences -> Other (et al)
 *   5 = Non-preferences -> Other (the rest)
 *
 * Anonymous or users without a recognized department stay in tier 0 so the
 * existing hybrid score ranks all listings uniformly.
 */
export function classifyRecommendationTier(params: {
  hasDepartment: boolean;
  personalized: boolean;
  isDepartmentPosted: boolean;
  isDepartmentRelated: boolean;
  isPreferenceMatch: boolean;
}): RecommendationTier {
  if (!params.hasDepartment) return 0;

  if (!params.personalized) {
    if (params.isDepartmentPosted) return 0;
    if (params.isDepartmentRelated) return 1;
    return 2;
  }

  if (params.isPreferenceMatch) {
    if (params.isDepartmentPosted) return 0;
    if (params.isDepartmentRelated) return 1;
    return 4;
  }

  if (params.isDepartmentPosted) return 2;
  if (params.isDepartmentRelated) return 3;
  return 5;
}

export const RECOMMENDATION_TIER_LABELS = {
  coldStart: {
    0: "department_posted",
    1: "department_related",
    2: "rest",
  },
  personalized: {
    0: "preference_department_posted",
    1: "preference_department_related",
    2: "non_preference_department_posted",
    3: "non_preference_department_related",
    4: "preference_other",
    5: "rest",
  },
} as const;
