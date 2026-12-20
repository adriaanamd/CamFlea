import { type DepartmentCode, normalizeDepartmentCode } from "../_shared/department.ts";
import {
  departmentKeywordScore,
  KEYWORD_RELATED_THRESHOLD,
} from "../_shared/department-keywords.ts";
import { mapScore } from "./scoring.ts";
import type { FeedListing, FeedSignals } from "./types.ts";

export const DEPARTMENT_PEER_THRESHOLDS = {
  /** Any normalized same-department peer transaction on this exact listing qualifies. */
  listing: 0.01,
  /** Lift-weighted same-department peer category affinity cutoff. */
  category: 0.5,
} as const;

export function resolveViewerDepartment(signals: FeedSignals): DepartmentCode | null {
  return normalizeDepartmentCode(signals.viewer_department);
}

/** True when the listing's seller belongs to the viewer's department. */
export function isListingDepartmentPosted(
  listing: Pick<FeedListing, "seller_id">,
  viewerDepartment: DepartmentCode | null,
  signals: FeedSignals,
): boolean {
  if (!viewerDepartment) return false;
  const sellerDept = normalizeDepartmentCode(signals.seller_departments?.[listing.seller_id]);
  return sellerDept === viewerDepartment;
}

/**
 * Computes a continuous [0, 1] department-relevance score blending curated
 * keyword rules with same-department peer listing and category signals.
 */
export function computeDepartmentRelatedScore(
  listing: FeedListing,
  viewerDepartment: DepartmentCode | null,
  signals: FeedSignals,
): {
  score: number;
  keywordScore: number;
  peerListingScore: number;
  peerCategoryScore: number;
  isRelated: boolean;
} {
  if (!viewerDepartment) {
    return {
      score: 0,
      keywordScore: 0,
      peerListingScore: 0,
      peerCategoryScore: 0,
      isRelated: false,
    };
  }
  const keywordScore = departmentKeywordScore(viewerDepartment, listing);
  const rawListingScore = signals.department_listings?.[listing.id] ?? 0;
  const peerListingScore = Number.isFinite(rawListingScore)
    ? Math.max(0, Math.min(1, rawListingScore))
    : 0;
  const peerCategoryScore = mapScore(signals.department_categories, listing.category);
  const score = Math.min(1, keywordScore * 0.5 + peerListingScore * 0.35 + peerCategoryScore * 0.15);
  const isRelated =
    keywordScore >= KEYWORD_RELATED_THRESHOLD ||
    peerListingScore >= DEPARTMENT_PEER_THRESHOLDS.listing ||
    peerCategoryScore >= DEPARTMENT_PEER_THRESHOLDS.category;
  return { score, keywordScore, peerListingScore, peerCategoryScore, isRelated };
}
