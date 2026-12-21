import { type AuthContext, getAuthContext } from "../_shared/security.ts";
import { createEndpoint } from "../_shared/http.ts";
import { parseJsonBody } from "../_shared/validation.ts";
import { getListingWatchStatus, toggleListingWatch } from "../_domains/listings/service.ts";

export type ListingWatchDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
};

const defaultDeps: ListingWatchDeps = { getAuthContext };

export function createListingWatchHandler(deps: ListingWatchDeps = defaultDeps) {
  return createEndpoint(["GET", "POST"], "listing-watch", async (req) => {
    const ctx = await deps.getAuthContext(req);
    if (req.method === "GET") {
      return await getListingWatchStatus(ctx, new URL(req.url).searchParams.get("id"));
    }
    const body = await parseJsonBody(req);
    return await toggleListingWatch(ctx, body);
  });
}
