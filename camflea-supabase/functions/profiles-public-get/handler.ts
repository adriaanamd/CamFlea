import {
  ApiError,
  getAuthContext,
  requireUser,
  unwrap,
} from "../_shared/client.ts";
import { createEndpoint } from "../_shared/endpoint.ts";
import { LISTING_PROJECTION } from "../_shared/validation.ts";

export type ProfilesPublicGetDeps = {
  getAuthContext(req: Request): ReturnType<typeof getAuthContext>;
};

const defaultDeps: ProfilesPublicGetDeps = { getAuthContext };
const PUBLIC_PROFILE_PROJECTION =
  "user_id,first_name,last_name,school,program,year_level,profile_image,bio";
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function createProfilesPublicGetHandler(
  deps: ProfilesPublicGetDeps = defaultDeps,
) {
  return createEndpoint(["GET"], "profiles-public-get", async (req) => {
    const ctx = await deps.getAuthContext(req);
    requireUser(ctx);

    const id = new URL(req.url).searchParams.get("id")?.trim() ?? "";
    if (!UUID_PATTERN.test(id)) throw new ApiError("Invalid student id.");

    const [profileResult, listingsResult] = await Promise.all([
      ctx.db
        .from("student_profiles")
        .select(PUBLIC_PROFILE_PROJECTION)
        .eq("user_id", id)
        .maybeSingle(),
      ctx.db
        .from("marketplace_listings")
        .select(LISTING_PROJECTION)
        .eq("seller_id", id)
        .in("status", ["available", "reserved", "sold"])
        .order("created_at", { ascending: false }),
    ]);
    const profile = unwrap(profileResult);
    if (!profile) return { profile: null, listings: [] };
    const listings = unwrap(listingsResult) ?? [];
    // RLS exposes available listings to other students, while reserved and sold
    // rows are returned only to the owner or an authorized transaction participant.
    // Keep the status buckets in the response so the owner profile can mirror the
    // legacy selling/sold views without making private transaction history public.
    return {
      profile,
      listings: listings.filter((listing) => listing.status === "available"),
      listingSections: {
        available: listings.filter((listing) => listing.status === "available"),
        reserved: listings.filter((listing) => listing.status === "reserved"),
        sold: listings.filter((listing) => listing.status === "sold"),
      },
    };
  });
}
