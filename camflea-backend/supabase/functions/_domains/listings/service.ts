import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { ApiError } from "../../_shared/http.ts";
import { type AuthContext, requireUser } from "../../_shared/security.ts";
import { type Body, parseCsvIds, str } from "../../_shared/validation.ts";
import {
  applyOwnedListingChange,
  findListingById,
  findListingTitlesByIds,
  findSellerDisplayName,
  insertListing,
  isUserWatchingListing,
  setListingWatchState,
} from "./repository.ts";
import {
  buildCreateListingRow,
  buildManageListingChanges,
  requireListingUuid,
} from "./validation.ts";

export async function createListing(ctx: AuthContext, body: Body): Promise<{ id: string }> {
  const user = requireUser(ctx);
  const row = buildCreateListingRow(user.id, body);
  await insertListing(ctx.db, row);
  return { id: row.id };
}

export async function getListingOrTitles(db: SupabaseClient, params: URLSearchParams) {
  const idsParam = params.get("ids");
  if (idsParam !== null) {
    const ids = parseCsvIds(idsParam, 100);
    if (!ids.length) return {};
    const rows = await findListingTitlesByIds(db, ids);
    return Object.fromEntries(rows.map((row) => [row.id, row.title]));
  }

  const id = params.get("id")?.trim();
  if (!id || id.length > 64) {
    throw new ApiError("Invalid listing id.");
  }

  const listing = await findListingById(db, id);
  if (!listing) return { listing: null, seller: null };
  const seller = await findSellerDisplayName(db, listing.seller_id);
  return { listing, seller };
}

export async function manageOwnedListing(ctx: AuthContext, body: Body): Promise<{ ok: true }> {
  requireUser(ctx);
  const input = buildManageListingChanges(body);
  await applyOwnedListingChange(ctx.db, input);
  return { ok: true };
}

export async function getListingWatchStatus(
  ctx: AuthContext,
  rawListingId: string | null,
): Promise<{ watching: boolean }> {
  const user = requireUser(ctx);
  const listingId = requireListingUuid(rawListingId?.trim() ?? "");
  return { watching: await isUserWatchingListing(ctx.db, listingId, user.id) };
}

export async function toggleListingWatch(
  ctx: AuthContext,
  body: Body,
): Promise<{ ok: true; watching: boolean }> {
  requireUser(ctx);
  const listingId = requireListingUuid(str(body, "listingId", 64));
  const action = String(body["action"] ?? "subscribe");
  if (action !== "subscribe" && action !== "unsubscribe") {
    throw new ApiError("Invalid watch action.");
  }
  await setListingWatchState(ctx.db, listingId, action);
  return { ok: true, watching: action === "subscribe" };
}
