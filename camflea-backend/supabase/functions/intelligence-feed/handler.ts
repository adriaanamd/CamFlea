import { ApiError, type AuthContext, getAuthContext, unwrap } from "../_shared/client.ts";
import { resolveDepartment } from "../_shared/department.ts";
import { createEndpoint } from "../_shared/endpoint.ts";
import { LISTING_PROJECTION, profilesByIds } from "../_shared/validation.ts";
import { rankFeed, rankFeedWithMeta } from "./rank-feed.ts";
import { clearSignalsCache, getCachedSignals } from "./signals-cache.ts";
import type { FeedListing, FeedSignals } from "./types.ts";

export { clearSignalsCache, rankFeed, rankFeedWithMeta };

export type IntelligenceFeedDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
};

const defaultDeps: IntelligenceFeedDeps = { getAuthContext };

async function loadSignals(ctx: AuthContext): Promise<FeedSignals> {
  const key = ctx.user?.id ?? "anon";
  return await getCachedSignals(key, async () => {
    const value = unwrap(await ctx.db.rpc("marketplace_intelligence_signals"));
    return (value ?? {}) as FeedSignals;
  });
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
    const [result, signals] = await Promise.all([
      scope === "landing"
        ? listingQuery.eq("status", "available").limit(300)
        : listingQuery.in("status", ["available", "reserved", "sold"]).limit(500),
      loadSignals(ctx),
    ]);
    const listings = (unwrap(result) ?? []) as FeedListing[];
    const ranked = rankFeed(listings, signals, ctx.user?.id ?? null);

    if (scope === "landing") return ranked.slice(0, 60);

    const ids = [...new Set(ranked.map((listing) => listing.seller_id))];
    const profiles = await profilesByIds<{
      user_id: string;
      first_name: string;
      last_name: string;
      school: string | null;
      program: string | null;
    }>(ctx.db, ids, "user_id,first_name,last_name,school,program");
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
  });
}
