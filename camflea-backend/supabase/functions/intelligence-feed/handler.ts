import { type AuthContext, getAuthContext } from "../_shared/security.ts";
import { createEndpoint } from "../_shared/http.ts";
import { rankFeed, rankFeedWithMeta } from "../_domains/recommendations/rank-feed.ts";
import { getRankedIntelligenceFeed } from "../_domains/recommendations/service.ts";
import { clearSignalsCache } from "../_domains/recommendations/signals-cache.ts";

export { clearSignalsCache, rankFeed, rankFeedWithMeta };

export type IntelligenceFeedDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
};

const defaultDeps: IntelligenceFeedDeps = { getAuthContext };

export function createIntelligenceFeedHandler(deps: IntelligenceFeedDeps = defaultDeps) {
  return createEndpoint(["GET"], "intelligence-feed", async (req) => {
    const ctx = await deps.getAuthContext(req);
    const scope = new URL(req.url).searchParams.get("scope");
    return await getRankedIntelligenceFeed(ctx, scope);
  });
}
