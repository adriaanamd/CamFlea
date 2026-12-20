import { type AuthContext, getAuthContext, requireUser, unwrap } from "../_shared/client.ts";
import { createEndpoint } from "../_shared/endpoint.ts";
import { parseJsonBody, str } from "../_shared/validation.ts";

export type TransactionsCartAddDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
};

const defaultDeps: TransactionsCartAddDeps = { getAuthContext };

export function createTransactionsCartAddHandler(
  deps: TransactionsCartAddDeps = defaultDeps,
) {
  return createEndpoint(["POST"], "transactions-cart-add", async (req) => {
    const ctx = await deps.getAuthContext(req);
    requireUser(ctx);
    const body = await parseJsonBody(req);

    unwrap(
      await ctx.db.rpc("marketplace_add_to_cart", {
        _listing_id: str(body, "listingId", 64),
      }),
    );
    return { ok: true };
  });
}
