import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { logWarn } from "../../_shared/logging.ts";
import {
  LISTING_BUCKET,
  LISTING_PROJECTION,
  PUBLIC_PROFILE_PROJECTION,
} from "../../_shared/projections.ts";
import { unwrap } from "../../_shared/security.ts";
import { profilesByIds } from "../../_shared/validation.ts";

export async function findProfileNamesByIds(db: SupabaseClient, ids: string[]) {
  return await profilesByIds<{
    user_id: string;
    first_name: string;
    last_name: string;
  }>(db, ids, "user_id,first_name,last_name");
}

export async function findPublicProfileById(db: SupabaseClient, id: string) {
  return unwrap(
    await db
      .from("student_profiles")
      .select(PUBLIC_PROFILE_PROJECTION)
      .eq("user_id", id)
      .maybeSingle(),
  );
}

export async function findPublicListingsForSeller(db: SupabaseClient, sellerId: string) {
  return (unwrap(
    await db
      .from("marketplace_listings")
      .select(LISTING_PROJECTION)
      .eq("seller_id", sellerId)
      .in("status", ["available", "reserved", "sold"])
      .order("created_at", { ascending: false }),
  ) ?? []) as { status: string; [key: string]: unknown }[];
}

export async function uploadProfileAvatar(
  db: SupabaseClient,
  path: string,
  photo: File,
): Promise<void> {
  unwrap(await db.storage.from(LISTING_BUCKET).upload(path, photo, { contentType: photo.type }));
}

export async function removeProfileAvatarSafely(
  db: SupabaseClient,
  path: string,
  logSink?: (line: string) => void,
): Promise<void> {
  try {
    const { error } = await db.storage.from(LISTING_BUCKET).remove([path]);
    if (error) {
      logWarn("profiles-update", "avatar cleanup failed", { error: error.message }, logSink);
    }
  } catch (error) {
    logWarn("profiles-update", "avatar cleanup threw", {
      error: error instanceof Error ? error.message : String(error),
    }, logSink);
  }
}

export async function updateStudentProfileRow(
  db: SupabaseClient,
  userId: string,
  fields: Record<string, unknown>,
) {
  return await db
    .from("student_profiles")
    .update(fields)
    .eq("user_id", userId)
    .select("user_id")
    .single();
}
