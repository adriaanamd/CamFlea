import { type AuthContext, getAuthContext } from "../_shared/security.ts";
import { createEndpoint } from "../_shared/http.ts";
import { parseJsonBody } from "../_shared/validation.ts";
import { getSellerReviews, submitPurchaseFeedback } from "../_domains/feedback/service.ts";

export type FeedbackDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
};

const defaultDeps: FeedbackDeps = { getAuthContext };

export function createFeedbackHandler(deps: FeedbackDeps = defaultDeps) {
  return createEndpoint(["GET", "POST"], "feedback", async (req) => {
    const ctx = await deps.getAuthContext(req);
    if (req.method === "GET") {
      return await getSellerReviews(ctx, new URL(req.url).searchParams.get("sellerId"));
    }
    const body = await parseJsonBody(req);
    return await submitPurchaseFeedback(ctx, body);
  });
}
