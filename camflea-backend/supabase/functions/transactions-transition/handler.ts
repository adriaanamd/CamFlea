import { type AuthContext, getAuthContext } from "../_shared/security.ts";
import { createEndpoint } from "../_shared/http.ts";
import { parseJsonBody } from "../_shared/validation.ts";
import { transitionTransaction } from "../_domains/transactions/service.ts";

export type TransactionsTransitionDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
};

const defaultDeps: TransactionsTransitionDeps = { getAuthContext };

export function createTransactionsTransitionHandler(
  deps: TransactionsTransitionDeps = defaultDeps,
) {
  return createEndpoint(["POST"], "transactions-transition", async (req) => {
    const ctx = await deps.getAuthContext(req);
    const body = await parseJsonBody(req);
    return await transitionTransaction(ctx, body);
  });
}
