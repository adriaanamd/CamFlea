import { type AuthContext, getAuthContext } from "../_shared/security.ts";
import { createEndpoint } from "../_shared/http.ts";
import { loadMarketplaceBootstrap } from "../_domains/bootstrap/service.ts";

export type MarketplaceBootstrapDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
};

const defaultDeps: MarketplaceBootstrapDeps = { getAuthContext };

export function createMarketplaceBootstrapHandler(
  deps: MarketplaceBootstrapDeps = defaultDeps,
) {
  return createEndpoint(["GET"], "marketplace-bootstrap", async (req) => {
    const ctx = await deps.getAuthContext(req);
    return await loadMarketplaceBootstrap(ctx);
  });
}
