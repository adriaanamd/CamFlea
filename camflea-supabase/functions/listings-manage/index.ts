import {
  ApiError,
  getAuthContext,
  requireUser,
  unwrap,
} from "../_shared/client.ts";
import { createEndpoint } from "../_shared/endpoint.ts";
import { num, parseJsonBody, str, strList } from "../_shared/validation.ts";

Deno.serve(createEndpoint(["POST"], "listings-manage", async (req) => {
  const ctx = await getAuthContext(req);
  requireUser(ctx);
  const body = await parseJsonBody(req);
  const id = str(body, "id", 64);
  if (body.action !== "remove" && body.action !== "edit") {
    throw new ApiError("Invalid action.");
  }
  const changes = body.action === "remove" ? null : {
    title: str(body, "title", 120),
    description: str(body, "description", 5000),
    meetingPlace: str(body, "meetingPlace", 160),
    category: str(body, "category", 100),
    condition: str(body, "condition", 50),
    photos: strList(body, "photos", 5),
    priceType: str(body, "priceType", 10),
    price: body.priceType === "single" ? num(body.price) : null,
    priceMin: body.priceType === "range" ? num(body.priceMin) : null,
    priceMax: body.priceType === "range" ? num(body.priceMax) : null,
  };
  if (
    changes && !(
      changes.priceType === "hidden" ||
      (changes.priceType === "single" && changes.price !== null) ||
      (changes.priceType === "range" && changes.priceMin !== null &&
        changes.priceMax !== null && changes.priceMin <= changes.priceMax)
    )
  ) throw new ApiError("Invalid price.");
  unwrap(
    await ctx.db.rpc("change_owned_listing", {
      _id: id,
      _changes: changes,
      _media: body.media ?? {},
    }),
  );
  return { ok: true };
}));
