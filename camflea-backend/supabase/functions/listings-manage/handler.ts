import { type AuthContext, getAuthContext } from "../_shared/security.ts";
import { createEndpoint } from "../_shared/http.ts";
import { parseJsonBody } from "../_shared/validation.ts";
import { manageOwnedListing } from "../_domains/listings/service.ts";

export type ListingsManageDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
};

const defaultDeps: ListingsManageDeps = { getAuthContext };

export function createListingsManageHandler(deps: ListingsManageDeps = defaultDeps) {
  return createEndpoint(["POST"], "listings-manage", async (req) => {
    const ctx = await deps.getAuthContext(req);
    const body = await parseJsonBody(req);
    return await manageOwnedListing(ctx, body);
  });
}
