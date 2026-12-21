import { type AuthContext, getAuthContext } from "../_shared/security.ts";
import { createEndpoint } from "../_shared/http.ts";
import { getRankedIntelligenceFeed } from "../_domains/recommendations/service.ts";

export type ListingsListDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
};

const defaultDeps: ListingsListDeps = { getAuthContext };

export function createListingsListHandler(deps: ListingsListDeps = defaultDeps) {
  return createEndpoint(["GET"], "listings-list", async (req) => {
    const ctx = await deps.getAuthContext(req);
    const scope = new URL(req.url).searchParams.get("scope");
    return await getRankedIntelligenceFeed(ctx, scope);
  });
}
