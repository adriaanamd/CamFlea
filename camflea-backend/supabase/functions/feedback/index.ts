import {
  ApiError,
  getAuthContext,
  requireUser,
  unwrap,
} from "../_shared/client.ts";
import { createEndpoint } from "../_shared/endpoint.ts";
import { optStr, parseJsonBody, str } from "../_shared/validation.ts";

Deno.serve(createEndpoint(["GET", "POST"], "feedback", async (req) => {
  const ctx = await getAuthContext(req);
  requireUser(ctx);
  if (req.method === "GET") {
    const id = new URL(req.url).searchParams.get("sellerId");
    if (!id) throw new ApiError("Seller required");
    return {
      reviews: unwrap(await ctx.db.rpc("seller_reviews", { _seller_id: id })),
    };
  }
  const body = await parseJsonBody(req);
  const rating = body.rating;
  if (
    typeof rating !== "number" || !Number.isInteger(rating) || rating < 1 ||
    rating > 5
  ) {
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
}));
