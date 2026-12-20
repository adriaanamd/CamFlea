import { ApiError, createRequestClient, unwrap } from "../_shared/client.ts";
import { createEndpoint } from "../_shared/endpoint.ts";
import { LISTING_PROJECTION, profilesByIds } from "../_shared/validation.ts";

export type ListingsGetDeps = {
  createClient(req: Request): ReturnType<typeof createRequestClient>;
};

const defaultDeps: ListingsGetDeps = { createClient: createRequestClient };

export function createListingsGetHandler(deps: ListingsGetDeps = defaultDeps) {
  return createEndpoint(["GET"], "listings-get", async (req) => {
    const db = deps.createClient(req);
    const params = new URL(req.url).searchParams;
    const idsParam = params.get("ids");

    if (idsParam !== null) {
      const ids = idsParam
        .split(",")
        .map((id) => id.trim())
        .filter(Boolean)
        .slice(0, 100);
      if (!ids.length) return {};
      const rows =
        unwrap(
          await db.from("marketplace_listings").select("id,title").in("id", ids),
        ) ?? [];
      return Object.fromEntries(
        rows.map((row: { id: string; title: string }) => [row.id, row.title]),
      );
    }

    const id = params.get("id")?.trim();
    if (!id || id.length > 64) {
      throw new ApiError("Invalid listing id.");
    }

    const listing = unwrap(
      await db
        .from("marketplace_listings")
        .select(LISTING_PROJECTION)
        .eq("id", id)
        .maybeSingle(),
    );
    if (!listing) return { listing: null, seller: null };

    const [profile] = await profilesByIds<{
      user_id: string;
      first_name: string;
      last_name: string;
    }>(db, [listing.seller_id], "user_id,first_name,last_name");

    return {
      listing,
      seller: profile ? `${profile.first_name} ${profile.last_name}`.trim() : null,
    };
  });
}
