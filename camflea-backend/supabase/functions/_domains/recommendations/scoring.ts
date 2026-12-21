import type { FeedInteraction, FeedListing } from "./types.ts";

const STOP_WORDS = new Set([
  "and",
  "the",
  "for",
  "with",
  "from",
  "this",
  "that",
  "you",
  "your",
  "are",
  "was",
  "new",
  "used",
  "item",
  "sale",
  "campus",
  "student",
  "good",
  "like",
]);

export function normalize(value: string) {
  return value.trim().toLocaleLowerCase();
}

export function tokenize(value: string) {
  const words = value
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase()
    .match(/[\p{L}\p{N}]{2,}/gu) ?? [];
  return new Set(words.filter((word) => !STOP_WORDS.has(word)).slice(0, 160));
}

export function tokenSimilarity(left: string, right: string) {
  const leftTokens = tokenize(left);
  const rightTokens = tokenize(right);
  if (!leftTokens.size || !rightTokens.size) return 0;
  let overlap = 0;
  for (const token of leftTokens) if (rightTokens.has(token)) overlap += 1;
  return overlap / Math.sqrt(leftTokens.size * rightTokens.size);
}

export function listingPrice(
  listing: Pick<FeedListing, "price_type" | "price" | "price_min" | "price_max">,
) {
  if (listing.price_type === "range") {
    if (listing.price_min != null && listing.price_max != null) {
      return (listing.price_min + listing.price_max) / 2;
    }
    return listing.price_min ?? listing.price_max;
  }
  return listing.price;
}

export function priceSimilarity(left: number | null | undefined, right: number | null | undefined) {
  if (left == null || right == null || left < 0 || right < 0) return 0;
  return Math.exp(-Math.abs(Math.log((left + 1) / (right + 1))));
}

export function mapScore(scores: Record<string, number> | undefined, key: string) {
  if (!scores) return 0;
  const value = scores[normalize(key)] ?? scores[key] ?? 0;
  return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
}

export function listingText(
  listing: Pick<FeedListing, "title" | "description" | "category" | "condition">,
) {
  return `${listing.title} ${listing.description} ${listing.category} ${listing.condition}`;
}

export function contentScore(listing: FeedListing, interactions: FeedInteraction[]) {
  if (!interactions.length) return 0;
  let weightedScore = 0;
  let totalWeight = 0;
  const candidateText = listingText(listing);
  const candidatePrice = listingPrice(listing);

  for (const interaction of interactions) {
    if (interaction.listing_id === listing.id) continue;
    const weight = Number.isFinite(interaction.weight) ? Math.max(0, interaction.weight) : 0;
    if (!weight) continue;
    const sameCategory = normalize(interaction.category) === normalize(listing.category) ? 1 : 0;
    const sameCondition = normalize(interaction.condition) === normalize(listing.condition) ? 1 : 0;
    const lexical = tokenSimilarity(candidateText, listingText(interaction));
    const price = priceSimilarity(candidatePrice, interaction.price);
    const similarity = sameCategory * 0.5 + lexical * 0.32 + sameCondition * 0.1 + price * 0.08;
    weightedScore += similarity * weight;
    totalWeight += weight;
  }

  return totalWeight ? weightedScore / totalWeight : 0;
}

export function freshnessScore(createdAt: string, now = Date.now()) {
  const ageMs = Math.max(0, now - Date.parse(createdAt));
  if (!Number.isFinite(ageMs)) return 0;
  return Math.exp(-ageMs / (35 * 24 * 60 * 60 * 1000));
}

export function hybridScore(params: {
  listing: FeedListing;
  personalized: boolean;
  cbf: number;
  collaborative: number;
  community: number;
  freshness: number;
}) {
  const pinned = params.listing.is_pinned ? 1 : 0;
  const verified = params.listing.is_verified ? 1 : 0;
  const cf = params.personalized
    ? params.collaborative * 0.85 + params.community * 0.15
    : params.community;
  return params.personalized
    ? params.cbf * 0.48 + cf * 0.38 + params.freshness * 0.09 + pinned * 0.03 + verified * 0.02
    : cf * 0.65 + params.freshness * 0.22 + pinned * 0.08 + verified * 0.05;
}
