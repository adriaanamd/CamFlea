import {
  computeDepartmentRelatedScore,
  isListingDepartmentPosted,
  resolveViewerDepartment,
} from "./department-relevance.ts";
import { isPreferenceMatch, viewerCategoryShares } from "./preferences.ts";
import { contentScore, freshnessScore, hybridScore, mapScore } from "./scoring.ts";
import { classifyRecommendationTier } from "./tiers.ts";
import type { FeedListing, FeedSignals, RankedFeedEntry } from "./types.ts";

/**
 * Ranks listings using strict department/preference tiers while keeping the
 * existing hybrid content-based + collaborative score inside each tier.
 */
export function rankFeedWithMeta<T extends FeedListing>(
  listings: T[],
  signals: FeedSignals,
  viewerId: string | null,
  options: { now?: number } = {},
): RankedFeedEntry<T>[] {
  const interactions = signals.interactions ?? [];
  const personalized = interactions.length > 0;
  const viewerDepartment = viewerId ? resolveViewerDepartment(signals) : null;
  const categoryShares = viewerCategoryShares(interactions);
  const now = options.now ?? Date.now();

  return listings
    .filter((listing) => !viewerId || listing.seller_id !== viewerId)
    .map((listing) => {
      const cbf = contentScore(listing, interactions);
      const collaborative = mapScore(signals.collaborative, listing.category);
      const community = mapScore(signals.community, listing.category);
      const freshness = freshnessScore(listing.created_at, now);
      const score = hybridScore({
        listing,
        personalized,
        cbf,
        collaborative,
        community,
        freshness,
      });

      const posted = isListingDepartmentPosted(listing, viewerDepartment, signals);
      const related = computeDepartmentRelatedScore(listing, viewerDepartment, signals);
      const preferenceMatch = isPreferenceMatch({
        listing,
        interactions,
        categoryShares,
        cbf,
        collaborative,
      });
      const tier = classifyRecommendationTier({
        hasDepartment: Boolean(viewerDepartment),
        personalized,
        isDepartmentPosted: posted,
        isDepartmentRelated: related.isRelated,
        isPreferenceMatch: preferenceMatch,
      });

      return {
        listing,
        tier,
        score,
        departmentRelatedScore: related.score,
        isDepartmentPosted: posted,
        isDepartmentRelated: related.isRelated,
        isPreferenceMatch: preferenceMatch,
      };
    })
    .sort(
      (left, right) =>
        left.tier - right.tier ||
        right.score - left.score ||
        right.departmentRelatedScore - left.departmentRelatedScore ||
        right.listing.created_at.localeCompare(left.listing.created_at) ||
        left.listing.id.localeCompare(right.listing.id),
    );
}

/** Public wrapper returning only the ordered listings for API responses. */
export function rankFeed<T extends FeedListing>(
  listings: T[],
  signals: FeedSignals,
  viewerId: string | null,
  options: { now?: number } = {},
): T[] {
  return rankFeedWithMeta(listings, signals, viewerId, options).map(({ listing }) => listing);
}
