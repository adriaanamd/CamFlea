import { ApiError } from "../../_shared/http.ts";
import { type AuthContext, requireUser, unwrap } from "../../_shared/security.ts";
import { type Body, optStr, str } from "../../_shared/validation.ts";

export async function getSellerReviews(ctx: AuthContext, sellerId: string | null) {
  requireUser(ctx);
  if (!sellerId) throw new ApiError("Seller required");
  return {
    reviews:
      (unwrap(await ctx.db.rpc("seller_reviews", { _seller_id: sellerId })) ?? []) as unknown[],
  };
}

export async function submitPurchaseFeedback(ctx: AuthContext, body: Body): Promise<{ ok: true }> {
  requireUser(ctx);
  const rating = body.rating;
  if (typeof rating !== "number" || !Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new ApiError("Choose a rating from 1 to 5.");
  }
  unwrap(
    await ctx.db.rpc("submit_purchase_feedback", {
      _transaction_id: str(body, "transactionId", 64),
      _rating: rating,
      _message: optStr(body, "message", 1000) ?? "",
    }),
  );
  return { ok: true };
}
