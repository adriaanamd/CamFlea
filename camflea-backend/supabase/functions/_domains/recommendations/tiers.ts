import type { RecommendationTier } from "./types.ts";

/**
 * Assigns a strict priority tier (lower sorts first).
 * Cold-start: 0 = dept-posted, 1 = dept-related, 2 = rest.
 * Personalized: 0 = pref+posted, 1 = pref+related, 2 = non-pref+posted,
 * 3 = non-pref+related, 4 = pref+other, 5 = rest.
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
