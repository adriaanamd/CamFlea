import { type AuthContext, getAuthContext } from "../_shared/security.ts";
import { createEndpoint } from "../_shared/http.ts";
import { parseJsonBody } from "../_shared/validation.ts";
import { addListingToCart } from "../_domains/transactions/service.ts";

export type TransactionsCartAddDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
};

const defaultDeps: TransactionsCartAddDeps = { getAuthContext };

export function createTransactionsCartAddHandler(
  deps: TransactionsCartAddDeps = defaultDeps,
) {
  return createEndpoint(["POST"], "transactions-cart-add", async (req) => {
    const ctx = await deps.getAuthContext(req);
    const body = await parseJsonBody(req);
    return await addListingToCart(ctx, body);
  });
}
