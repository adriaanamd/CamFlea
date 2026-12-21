import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { unwrap } from "../../_shared/security.ts";
import { LISTING_PROJECTION } from "../../_shared/projections.ts";
import { profilesByIds } from "../../_shared/validation.ts";
import type { FeedListing, FeedSignals } from "./types.ts";

export type FeedScope = "landing" | "browse";

export type SellerProfileSummary = {
  user_id: string;
  first_name: string;
  last_name: string;
  school: string | null;
  program: string | null;
};

export async function fetchFeedListings(
  db: SupabaseClient,
  scope: FeedScope,
): Promise<FeedListing[]> {
  const query = db
    .from("marketplace_listings")
    .select(LISTING_PROJECTION)
    .order("created_at", { ascending: false });
  const result = scope === "landing"
    ? await query.eq("status", "available").limit(300)
    : await query.in("status", ["available", "reserved", "sold"]).limit(500);
  return (unwrap(result) ?? []) as FeedListing[];
}

export async function fetchIntelligenceSignals(db: SupabaseClient): Promise<FeedSignals> {
  const value = unwrap(await db.rpc("marketplace_intelligence_signals"));
  return (value ?? {}) as FeedSignals;
}

export async function fetchSellerSummaries(
  db: SupabaseClient,
  sellerIds: string[],
): Promise<SellerProfileSummary[]> {
  return await profilesByIds<SellerProfileSummary>(
    db,
    sellerIds,
    "user_id,first_name,last_name,school,program",
  );
}
