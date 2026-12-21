import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { unwrap } from "../../_shared/security.ts";
import { LISTING_PROJECTION } from "../../_shared/projections.ts";
import { profilesByIds } from "../../_shared/validation.ts";
import type { CreateListingRow, ManageListingInput } from "./validation.ts";

export async function insertListing(db: SupabaseClient, row: CreateListingRow): Promise<void> {
  unwrap(await db.from("marketplace_listings").insert(row));
}

export async function findListingTitlesByIds(
  db: SupabaseClient,
  ids: string[],
): Promise<{ id: string; title: string }[]> {
  return (unwrap(
    await db.from("marketplace_listings").select("id,title").in("id", ids),
  ) ?? []) as { id: string; title: string }[];
}

export async function findListingById(db: SupabaseClient, id: string) {
  return unwrap(
    await db
      .from("marketplace_listings")
      .select(LISTING_PROJECTION)
      .eq("id", id)
      .maybeSingle(),
  ) as { seller_id: string; [key: string]: unknown } | null;
}

export async function findSellerDisplayName(
  db: SupabaseClient,
  sellerId: string,
): Promise<string | null> {
  const [profile] = await profilesByIds<{
    user_id: string;
    first_name: string;
    last_name: string;
  }>(db, [sellerId], "user_id,first_name,last_name");
  return profile ? `${profile.first_name} ${profile.last_name}`.trim() : null;
}

export async function applyOwnedListingChange(
  db: SupabaseClient,
  input: ManageListingInput,
): Promise<void> {
  unwrap(
    await db.rpc("change_owned_listing", {
      _id: input.id,
      _changes: input.changes,
      _media: input.media,
    }),
  );
}

export async function isUserWatchingListing(
  db: SupabaseClient,
  listingId: string,
  watcherId: string,
): Promise<boolean> {
  const row = unwrap(
    await db.from("marketplace_listing_watchers")
      .select("listing_id")
      .eq("listing_id", listingId)
      .eq("watcher_id", watcherId)
      .maybeSingle(),
  );
  return Boolean(row);
}

export async function setListingWatchState(
  db: SupabaseClient,
  listingId: string,
  action: "subscribe" | "unsubscribe",
): Promise<void> {
  const rpcName = action === "subscribe"
    ? "marketplace_watch_listing"
    : "marketplace_unwatch_listing";
  unwrap(await db.rpc(rpcName, { _listing_id: listingId }));
}
