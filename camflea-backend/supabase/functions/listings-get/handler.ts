import { createRequestClient } from "../_shared/security.ts";
import { createEndpoint } from "../_shared/http.ts";
import { getListingOrTitles } from "../_domains/listings/service.ts";

export type ListingsGetDeps = {
  createClient(req: Request): ReturnType<typeof createRequestClient>;
};

const defaultDeps: ListingsGetDeps = { createClient: createRequestClient };

export function createListingsGetHandler(deps: ListingsGetDeps = defaultDeps) {
  return createEndpoint(["GET"], "listings-get", async (req) => {
    const db = deps.createClient(req);
    return await getListingOrTitles(db, new URL(req.url).searchParams);
  });
}
