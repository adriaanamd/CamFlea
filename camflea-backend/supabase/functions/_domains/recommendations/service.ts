import type { AuthContext } from "../../_shared/security.ts";
import { ApiError } from "../../_shared/http.ts";
import { resolveDepartment } from "../../_shared/department.ts";
import { rankFeed } from "./rank-feed.ts";
import {
  type FeedScope,
  fetchFeedListings,
  fetchIntelligenceSignals,
  fetchSellerSummaries,
} from "./repository.ts";
import { getCachedSignals } from "./signals-cache.ts";

export function parseFeedScope(raw: string | null): FeedScope {
  const scope = raw ?? "browse";
  if (scope !== "landing" && scope !== "browse") {
    throw new ApiError("Invalid feed scope.");
  }
  return scope;
}

export async function getRankedIntelligenceFeed(ctx: AuthContext, rawScope: string | null) {
  const scope = parseFeedScope(rawScope);
  const cacheKey = ctx.user?.id ?? "anon";
  const [listings, signals] = await Promise.all([
    fetchFeedListings(ctx.db, scope),
    getCachedSignals(cacheKey, () => fetchIntelligenceSignals(ctx.db)),
  ]);
  const ranked = rankFeed(listings, signals, ctx.user?.id ?? null);

  if (scope === "landing") return ranked.slice(0, 60);

  const ids = [...new Set(ranked.map((listing) => listing.seller_id))];
  const profiles = await fetchSellerSummaries(ctx.db, ids);
  const sellers = Object.fromEntries(
    profiles.map((profile) => [
      profile.user_id,
      {
        name: `${profile.first_name} ${profile.last_name}`.trim(),
        school: profile.school,
        department: resolveDepartment(profile.program),
      },
    ]),
  );
  return { listings: ranked, sellers };
}
