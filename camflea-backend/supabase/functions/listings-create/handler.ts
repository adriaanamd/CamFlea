import { type AuthContext, getAuthContext } from "../_shared/security.ts";
import { createEndpoint, jsonResponse } from "../_shared/http.ts";
import { parseJsonBody } from "../_shared/validation.ts";
import { createListing } from "../_domains/listings/service.ts";

export type ListingsCreateDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
};

const defaultDeps: ListingsCreateDeps = { getAuthContext };

export function createListingsCreateHandler(deps: ListingsCreateDeps = defaultDeps) {
  return createEndpoint(["POST"], "listings-create", async (req) => {
    const ctx = await deps.getAuthContext(req);
    const body = await parseJsonBody(req);
    return jsonResponse(await createListing(ctx, body), 201);
  });
}
