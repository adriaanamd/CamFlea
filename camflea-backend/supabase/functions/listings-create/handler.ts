import { type AuthContext, getAuthContext, requireUser, unwrap } from "../_shared/client.ts";
import { jsonResponse } from "../_shared/cors.ts";
import { createEndpoint } from "../_shared/endpoint.ts";
import { num, optStr, parseJsonBody, str, strList } from "../_shared/validation.ts";

export type ListingsCreateDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
};

const defaultDeps: ListingsCreateDeps = { getAuthContext };

export function createListingsCreateHandler(deps: ListingsCreateDeps = defaultDeps) {
  return createEndpoint(["POST"], "listings-create", async (req) => {
    const ctx = await deps.getAuthContext(req);
    const user = requireUser(ctx);
    const body = await parseJsonBody(req);

    const priceType = ["single", "range", "hidden"].includes(String(body["priceType"]))
      ? String(body["priceType"])
      : "single";

    const row = {
      id: optStr(body, "id", 64) ?? crypto.randomUUID(),
      seller_id: user.id,
      title: str(body, "title", 100),
      description: str(body, "description", 1500),
      category: str(body, "category", 100),
      condition: str(body, "condition", 50),
      meeting_place: str(body, "meetingPlace", 200),
      price_type: priceType,
      price: priceType === "single" ? num(body["price"]) : null,
      price_min: priceType === "range" ? num(body["priceMin"]) : null,
      price_max: priceType === "range" ? num(body["priceMax"]) : null,
      photos: strList(body, "photos", 5),
    };

    unwrap(await ctx.db.from("marketplace_listings").insert(row));
    return jsonResponse({ id: row.id }, 201);
  });
}
