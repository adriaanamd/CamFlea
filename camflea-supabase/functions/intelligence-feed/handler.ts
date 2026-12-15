import { ApiError, type AuthContext, getAuthContext, unwrap } from "../_shared/client.ts";
import { createEndpoint } from "../_shared/endpoint.ts";
import { LISTING_PROJECTION, profilesByIds } from "../_shared/validation.ts";

type FeedListing = {
  id: string;
  title: string;
  description: string;
  category: string;
  condition: string;
  price_type: string;
  price: number | null;
  price_min: number | null;
  price_max: number | null;
  seller_id: string;
  is_pinned: boolean;
  is_verified: boolean;
  created_at: string;
  [key: string]: unknown;
};

type FeedInteraction = {
  listing_id: string;
  title: string;
  description: string;
  category: string;
  condition: string;
  price: number | null;
  weight: number;
};

type FeedSignals = {
  interactions?: FeedInteraction[];
  collaborative?: Record<string, number>;
  community?: Record<string, number>;
};

export type IntelligenceFeedDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
};

const defaultDeps: IntelligenceFeedDeps = { getAuthContext };
const stopWords = new Set([
  "and", "the", "for", "with", "from", "this", "that", "you", "your", "are", "was", "new",
  "used", "item", "sale", "campus", "student", "good", "like",
]);

function normalize(value: string) {
  return value.trim().toLocaleLowerCase();
}

function tokenize(value: string) {
  const words = value
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase()
    .match(/[\p{L}\p{N}]{2,}/gu) ?? [];
  return new Set(words.filter((word) => !stopWords.has(word)).slice(0, 160));
}

function tokenSimilarity(left: string, right: string) {
  const leftTokens = tokenize(left);
  const rightTokens = tokenize(right);
  if (!leftTokens.size || !rightTokens.size) return 0;
  let overlap = 0;
  for (const token of leftTokens) if (rightTokens.has(token)) overlap += 1;
  return overlap / Math.sqrt(leftTokens.size * rightTokens.size);
}

function listingPrice(listing: Pick<FeedListing, "price_type" | "price" | "price_min" | "price_max">) {
  if (listing.price_type === "range") {
    if (listing.price_min != null && listing.price_max != null) {
      return (listing.price_min + listing.price_max) / 2;
    }
    return listing.price_min ?? listing.price_max;
  }
  return listing.price;
}

function priceSimilarity(left: number | null | undefined, right: number | null | undefined) {
  if (left == null || right == null || left < 0 || right < 0) return 0;
  return Math.exp(-Math.abs(Math.log((left + 1) / (right + 1))));
}

function mapScore(scores: Record<string, number> | undefined, category: string) {
  if (!scores) return 0;
  const value = scores[normalize(category)] ?? scores[category] ?? 0;
  return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
}

function contentScore(listing: FeedListing, interactions: FeedInteraction[]) {
  if (!interactions.length) return 0;
  let weightedScore = 0;
  let totalWeight = 0;
  const candidateText = `${listing.title} ${listing.description} ${listing.category} ${listing.condition}`;
  const candidatePrice = listingPrice(listing);

  for (const interaction of interactions) {
    if (interaction.listing_id === listing.id) continue;
    const weight = Number.isFinite(interaction.weight) ? Math.max(0, interaction.weight) : 0;
    if (!weight) continue;
    const sameCategory = normalize(interaction.category) === normalize(listing.category) ? 1 : 0;
    const sameCondition = normalize(interaction.condition) === normalize(listing.condition) ? 1 : 0;
    const lexical = tokenSimilarity(
      candidateText,
      `${interaction.title} ${interaction.description} ${interaction.category} ${interaction.condition}`,
    );
    const price = priceSimilarity(candidatePrice, interaction.price);
    const similarity = sameCategory * 0.5 + lexical * 0.32 + sameCondition * 0.1 + price * 0.08;
    weightedScore += similarity * weight;
    totalWeight += weight;
  }

  return totalWeight ? weightedScore / totalWeight : 0;
}

function freshnessScore(createdAt: string) {
  const ageMs = Math.max(0, Date.now() - Date.parse(createdAt));
  if (!Number.isFinite(ageMs)) return 0;
  return Math.exp(-ageMs / (35 * 24 * 60 * 60 * 1000));
}

/** Hybrid content-based and collaborative ranking, with private activity kept inside the signal RPC. */
export function rankFeed<T extends FeedListing>(
  listings: T[],
  signals: FeedSignals,
  viewerId: string | null,
) {
  const interactions = signals.interactions ?? [];
  const personalized = interactions.length > 0;
  return listings
    .map((listing) => {
      const cbf = contentScore(listing, interactions);
      const collaborative = mapScore(signals.collaborative, listing.category);
      const community = mapScore(signals.community, listing.category);
      const freshness = freshnessScore(listing.created_at);
      const pinned = listing.is_pinned ? 1 : 0;
      const verified = listing.is_verified ? 1 : 0;
      const cf = personalized ? collaborative * 0.85 + community * 0.15 : community;
      const score = personalized
        ? cbf * 0.48 + cf * 0.38 + freshness * 0.09 + pinned * 0.03 + verified * 0.02
        : cf * 0.65 + freshness * 0.22 + pinned * 0.08 + verified * 0.05;
      return { listing, score };
    })
    .filter(({ listing }) => !viewerId || listing.seller_id !== viewerId)
    .sort(
      (left, right) =>
        right.score - left.score ||
        right.listing.created_at.localeCompare(left.listing.created_at) ||
        left.listing.id.localeCompare(right.listing.id),
    )
    .map(({ listing }) => listing);
}

// Ranking signals change slowly; reuse them briefly per viewer within one instance.
const SIGNALS_TTL_MS = 30_000;
const signalsCache = new Map<string, { at: number; value: unknown }>();

async function cachedSignals(ctx: AuthContext) {
  const key = ctx.user?.id ?? "anon";
  const hit = signalsCache.get(key);
  if (hit && Date.now() - hit.at < SIGNALS_TTL_MS) return hit.value;
  const value = unwrap(await ctx.db.rpc("marketplace_intelligence_signals"));
  if (signalsCache.size > 500) signalsCache.clear();
  signalsCache.set(key, { at: Date.now(), value });
  return value;
}

export function createIntelligenceFeedHandler(deps: IntelligenceFeedDeps = defaultDeps) {
  return createEndpoint(["GET"], "intelligence-feed", async (req) => {
    const ctx = await deps.getAuthContext(req);
    const params = new URL(req.url).searchParams;
    const scope = params.get("scope") ?? "browse";
    if (scope !== "landing" && scope !== "browse") {
      throw new ApiError("Invalid feed scope.");
    }

    const listingQuery = ctx.db
      .from("marketplace_listings")
      .select(LISTING_PROJECTION)
      .order("created_at", { ascending: false });
    const [result, signalsResult] = await Promise.all([
      scope === "landing"
        ? listingQuery.eq("status", "available").limit(300)
        : listingQuery.in("status", ["available", "reserved", "sold"]).limit(500),
      cachedSignals(ctx),
    ]);
    const listings = (unwrap(result) ?? []) as FeedListing[];
    const signals = signalsResult as FeedSignals;
    const ranked = rankFeed(listings, signals ?? {}, ctx.user?.id ?? null);

    if (scope === "landing") return ranked.slice(0, 60);

    const ids = [...new Set(ranked.map((listing) => listing.seller_id))];
    const profiles = await profilesByIds<{
      user_id: string;
      first_name: string;
      last_name: string;
      school: string | null;
    }>(ctx.db, ids, "user_id,first_name,last_name,school");
    const sellers = Object.fromEntries(
      profiles.map((profile) => [
        profile.user_id,
        { name: `${profile.first_name} ${profile.last_name}`.trim(), school: profile.school },
      ]),
    );
    return { listings: ranked, sellers };
  });
}
