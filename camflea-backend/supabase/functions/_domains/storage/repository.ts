import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { ApiError } from "../../_shared/http.ts";
import { logWarn } from "../../_shared/logging.ts";
import { LISTING_BUCKET } from "../../_shared/projections.ts";
import { unwrap } from "../../_shared/security.ts";

export async function createSignedUploadToken(
  db: SupabaseClient,
  path: string,
): Promise<{ path: string; token: string }> {
  const { data, error } = await db.storage.from(LISTING_BUCKET).createSignedUploadUrl(path);
  if (error || !data) {
    throw new ApiError(error?.message ?? "Could not prepare the upload.");
  }
  return { path, token: data.token };
}

export async function createSignedReadUrls(
  db: SupabaseClient,
  paths: string[],
): Promise<{ path: string; signedUrl: string | null }[]> {
  return (unwrap(await db.storage.from(LISTING_BUCKET).createSignedUrls(paths, 3600)) ?? []) as {
    path: string;
    signedUrl: string | null;
  }[];
}

export async function removeListingObjects(
  db: SupabaseClient,
  paths: string[],
  logSink?: (line: string) => void,
): Promise<void> {
  if (!paths.length) return;
  const { error } = await db.storage.from(LISTING_BUCKET).remove(paths);
  if (error) {
    logWarn("storage-remove-uploads", "object removal failed", {
      count: paths.length,
      error: error.message,
    }, logSink);
  }
}
