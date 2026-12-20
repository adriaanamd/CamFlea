import { type AuthContext, getAuthContext, requireUser, unwrap } from "../_shared/client.ts";
import { createEndpoint } from "../_shared/endpoint.ts";
import { optStr, parseJsonBody, str } from "../_shared/validation.ts";

export type TransactionsTransitionDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
};

const defaultDeps: TransactionsTransitionDeps = { getAuthContext };

export function createTransactionsTransitionHandler(
  deps: TransactionsTransitionDeps = defaultDeps,
) {
  return createEndpoint(["POST"], "transactions-transition", async (req) => {
    const ctx = await deps.getAuthContext(req);
    requireUser(ctx);
    const body = await parseJsonBody(req);
    const reason = optStr(body, "reason", 500);

    unwrap(
      await ctx.db.rpc("marketplace_transition_transaction", {
        _transaction_id: str(body, "transactionId", 64),
        _action: str(body, "action", 32),
        ...(reason ? { _reason: reason } : {}),
      }),
    );
    return { ok: true };
  });
}
