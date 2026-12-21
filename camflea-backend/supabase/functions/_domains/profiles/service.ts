import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { ApiError } from "../../_shared/http.ts";
import { IMAGE_MIME_TYPES, MAX_IMAGE_BYTES, requireUuid } from "../../_shared/media.ts";
import { type AuthContext, requireUser, unwrap } from "../../_shared/security.ts";
import { type Body, optStr, str } from "../../_shared/validation.ts";
import {
  findProfileNamesByIds,
  findPublicListingsForSeller,
  findPublicProfileById,
  removeProfileAvatarSafely,
  updateStudentProfileRow,
  uploadProfileAvatar,
} from "./repository.ts";

export async function lookupProfileNames(db: SupabaseClient, ids: string[]) {
  if (!ids.length) return {};
  const rows = await findProfileNamesByIds(db, ids);
  return Object.fromEntries(
    rows.map((p) => [p.user_id, `${p.first_name} ${p.last_name}`.trim()]),
  );
}

export async function getPublicStudentProfile(ctx: AuthContext, rawId: string | null) {
  requireUser(ctx);
  const id = requireUuid(rawId?.trim() ?? "", "student id");

  const profile = await findPublicProfileById(ctx.db, id);
  if (!profile) return { profile: null, listings: [] };

  const listings = await findPublicListingsForSeller(ctx.db, id);
  const available = listings.filter((listing) => listing.status === "available");
  return {
    profile,
    listings: available,
    listingSections: {
      available,
      reserved: listings.filter((listing) => listing.status === "reserved"),
      sold: listings.filter((listing) => listing.status === "sold"),
    },
  };
}

export async function updateOwnProfile(
  ctx: AuthContext,
  body: Body,
  options: { logSink?: (line: string) => void } = {},
): Promise<{ ok: true }> {
  const user = requireUser(ctx);
  const fields = {
    first_name: str(body, "first_name", 80),
    last_name: str(body, "last_name", 80),
    program: optStr(body, "program", 160),
    school: optStr(body, "school", 160),
    year_level: optStr(body, "year_level", 80),
    bio: optStr(body, "bio", 1000),
  };

  const photo = body["photo"];
  let path: string | undefined;
  if (photo instanceof File && photo.size) {
    if (photo.size > MAX_IMAGE_BYTES || !IMAGE_MIME_TYPES.has(photo.type)) {
      throw new ApiError("Choose a JPEG, PNG or WebP photo up to 5 MB.");
    }
    path = `${user.id}/avatar/${crypto.randomUUID()}.${photo.type.slice(6)}`;
    await uploadProfileAvatar(ctx.db, path, photo);
  }

  const result = await updateStudentProfileRow(ctx.db, user.id, {
    ...fields,
    ...(path ? { profile_image: path } : {}),
  });
  if (result.error && path) {
    await removeProfileAvatarSafely(ctx.db, path, options.logSink);
  }
  unwrap(result);
  return { ok: true };
}
