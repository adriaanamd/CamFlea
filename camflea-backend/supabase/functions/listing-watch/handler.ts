import {
  ApiError,
  type AuthContext,
  getAuthContext,
  requireUser,
  unwrap,
} from "../_shared/client.ts";
import { createEndpoint } from "../_shared/endpoint.ts";
import { parseJsonBody, str } from "../_shared/validation.ts";

export type ListingWatchDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
};

const defaultDeps: ListingWatchDeps = { getAuthContext };
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function createListingWatchHandler(deps: ListingWatchDeps = defaultDeps) {
  return createEndpoint(["GET", "POST"], "listing-watch", async (req) => {
    const ctx = await deps.getAuthContext(req);
    const user = requireUser(ctx);
    const url = new URL(req.url);
    const body = req.method === "POST" ? await parseJsonBody(req) : null;
    const listingId = req.method === "GET"
      ? url.searchParams.get("id")?.trim() ?? ""
      : str(body!, "listingId", 64);
    if (!UUID_PATTERN.test(listingId)) throw new ApiError("Invalid listing id.");

    if (req.method === "GET") {
      const row = unwrap(
        await ctx.db.from("marketplace_listing_watchers")
          .select("listing_id")
          .eq("listing_id", listingId)
          .eq("watcher_id", user.id)
          .maybeSingle(),
      );
      return { watching: Boolean(row) };
    }

    const action = String(body!["action"] ?? "subscribe");
    if (action === "subscribe") {
      unwrap(await ctx.db.rpc("marketplace_watch_listing", { _listing_id: listingId }));
    } else if (action === "unsubscribe") {
      unwrap(await ctx.db.rpc("marketplace_unwatch_listing", { _listing_id: listingId }));
    } else {
      throw new ApiError("Invalid watch action.");
    }
    return { ok: true, watching: action === "subscribe" };
  });
}
