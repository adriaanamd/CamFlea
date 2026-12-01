import { ApiError, createRequestClient, unwrap } from "../_shared/client.ts";
import { createEndpoint } from "../_shared/endpoint.ts";
import { LISTING_PROJECTION, profilesByIds } from "../_shared/validation.ts";

export type ListingsListDeps = {
  createClient(req: Request): ReturnType<typeof createRequestClient>;
};

const defaultDeps: ListingsListDeps = { createClient: createRequestClient };

export function createListingsListHandler(deps: ListingsListDeps = defaultDeps) {
  return createEndpoint(["GET"], "listings-list", async (req) => {
    const db = deps.createClient(req);
    const scope = new URL(req.url).searchParams.get("scope") ?? "browse";

    if (scope === "landing") {
      return (
        unwrap(
          await db
            .from("marketplace_listings")
            .select(LISTING_PROJECTION)
            .eq("status", "available")
            .order("is_pinned", { ascending: false })
            .order("created_at", { ascending: false })
            .limit(60),
        ) ?? []
      );
    }

    if (scope !== "browse") {
      throw new ApiError("Invalid listings scope.");
    }

    const listings =
      unwrap(
        await db
          .from("marketplace_listings")
          .select(LISTING_PROJECTION)
          .in("status", ["available", "reserved", "sold"])
          .order("created_at", { ascending: false }),
      ) ?? [];

    const ids = [...new Set(listings.map((row: { seller_id: string }) => row.seller_id))] as string[];
    const profiles = await profilesByIds<{
      user_id: string;
      first_name: string;
      last_name: string;
      school: string | null;
    }>(db, ids, "user_id,first_name,last_name,school");

    const sellers = Object.fromEntries(
      profiles.map((p) => [
        p.user_id,
        { name: `${p.first_name} ${p.last_name}`.trim(), school: p.school },
      ]),
    );
    return { listings, sellers };
  });
}
