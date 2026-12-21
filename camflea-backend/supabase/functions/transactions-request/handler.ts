import { type AuthContext, getAuthContext } from "../_shared/security.ts";
import { createEndpoint } from "../_shared/http.ts";
import { parseJsonBody } from "../_shared/validation.ts";
import { requestPurchase } from "../_domains/transactions/service.ts";

export type TransactionsRequestDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
};

const defaultDeps: TransactionsRequestDeps = { getAuthContext };

export function createTransactionsRequestHandler(
  deps: TransactionsRequestDeps = defaultDeps,
) {
  return createEndpoint(["POST"], "transactions-request", async (req) => {
    const ctx = await deps.getAuthContext(req);
    const body = await parseJsonBody(req);
    return await requestPurchase(ctx, body);
  });
}
