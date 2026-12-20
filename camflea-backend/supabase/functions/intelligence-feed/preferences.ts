import { listingText, normalize, tokenSimilarity } from "./scoring.ts";
import type { FeedInteraction, FeedListing } from "./types.ts";

export const PREFERENCE_THRESHOLDS = {
  /** Minimum weighted average content similarity across viewer interactions. */
  cbf: 0.2,
  /** Minimum fraction of viewer interaction weight in the listing's category. */
  categoryShare: 0.15,
  /** Minimum lexical overlap against any single past interaction. */
  lexical: 0.25,
  /** Minimum normalized collaborative score from similar buyers. */
  collaborative: 0.35,
} as const;

/** Builds a map of normalized category -> share of positive interaction weight in [0, 1]. */
export function viewerCategoryShares(interactions: readonly FeedInteraction[]): Map<string, number> {
  const weights = new Map<string, number>();
  let total = 0;
  for (const interaction of interactions) {
    const weight = Number.isFinite(interaction.weight) ? Math.max(0, interaction.weight) : 0;
    if (!weight) continue;
    const category = normalize(interaction.category);
    weights.set(category, (weights.get(category) ?? 0) + weight);
    total += weight;
  }
  if (!total) return new Map();
  const shares = new Map<string, number>();
  for (const [category, weight] of weights.entries()) {
    shares.set(category, weight / total);
  }
  return shares;
}

/** Returns the strongest lexical similarity between a listing and any other past interaction. */
export function maxLexicalSimilarity(
  listing: FeedListing,
  interactions: readonly FeedInteraction[],
): number {
  const candidateText = listingText(listing);
  let best = 0;
  for (const interaction of interactions) {
    if (interaction.listing_id === listing.id) continue;
    const weight = Number.isFinite(interaction.weight) ? Math.max(0, interaction.weight) : 0;
    if (!weight) continue;
    const similarity = tokenSimilarity(candidateText, listingText(interaction));
    if (similarity > best) best = similarity;
  }
  return best;
}

/**
 * Determines whether a listing aligns with a returning user's accumulated
 * transaction preferences (excluding generic campus-wide popularity).
 */
export function isPreferenceMatch(params: {
  listing: FeedListing;
  interactions: readonly FeedInteraction[];
  categoryShares: ReadonlyMap<string, number>;
  cbf: number;
  collaborative: number;
}): boolean {
  if (!params.interactions.length) return false;
  const share = params.categoryShares.get(normalize(params.listing.category)) ?? 0;
  if (params.cbf >= PREFERENCE_THRESHOLDS.cbf) return true;
  if (share >= PREFERENCE_THRESHOLDS.categoryShare) return true;
  if (params.collaborative >= PREFERENCE_THRESHOLDS.collaborative) return true;
  return maxLexicalSimilarity(params.listing, params.interactions) >= PREFERENCE_THRESHOLDS.lexical;
}
