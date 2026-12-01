import { type AuthContext, getAuthContext, requireUser, unwrap } from "../_shared/client.ts";
import { createEndpoint } from "../_shared/endpoint.ts";
import { parseJsonBody, str } from "../_shared/validation.ts";

export type ReportsSubmitDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
};

const defaultDeps: ReportsSubmitDeps = { getAuthContext };

export function createReportsSubmitHandler(deps: ReportsSubmitDeps = defaultDeps) {
  return createEndpoint(["POST"], "reports-submit", async (req) => {
    const ctx = await deps.getAuthContext(req);
    const user = requireUser(ctx);
    const body = await parseJsonBody(req);

    unwrap(
      await ctx.db.from("marketplace_reports").insert({
        reporter_id: user.id,
        listing_id: str(body, "listingId", 64),
        reported_user_id: str(body, "reportedUserId", 64),
        reason: str(body, "reason", 1000),
      }),
    );
    return { ok: true };
  });
}
