import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { ApiError } from "../../_shared/http.ts";
import { isSafeStoragePath, requireUuid } from "../../_shared/media.ts";
import { type AuthContext, requireUser } from "../../_shared/security.ts";
import { type Body, str, strList } from "../../_shared/validation.ts";
import {
  createSignedReadUrls,
  createSignedUploadToken,
  removeListingObjects,
} from "./repository.ts";

export async function createUploadUrls(ctx: AuthContext, body: Body) {
  const user = requireUser(ctx);
  const listingId = requireUuid(str(body, "listingId", 64), "listingId");
  const fileNames = strList(body, "fileNames", 5);
  const uploads: { path: string; token: string }[] = [];

  for (const name of fileNames) {
    const ext = name.split(".").pop()?.toLocaleLowerCase() ?? "";
    if (!/^(?:jpe?g|png|webp)$/.test(ext)) {
      throw new ApiError("Only JPEG, PNG, or WebP listing images are supported.");
    }
    const path = `${user.id}/${listingId}/${crypto.randomUUID()}.${ext}`;
    uploads.push(await createSignedUploadToken(ctx.db, path));
  }
  return { uploads };
}

export async function createSignedListingUrls(db: SupabaseClient, body: Body) {
  const paths = strList(body, "paths", 50).filter((p) => !/^https?:\/\//i.test(p));
  if (!paths.length) return {};

  const rows = await createSignedReadUrls(db, paths);
  return Object.fromEntries(
    rows
      .filter((r): r is { path: string; signedUrl: string } => Boolean(r.signedUrl))
      .map((r) => [r.path, r.signedUrl]),
  );
}

export async function removeOwnedUploads(
  ctx: AuthContext,
  body: Body,
  options: { logSink?: (line: string) => void } = {},
): Promise<{ ok: true }> {
  const user = requireUser(ctx);
  const prefix = `${user.id}/`;
  const paths = strList(body, "paths", 5).filter((p) => isSafeStoragePath(p, prefix));
  if (paths.length) {
    await removeListingObjects(ctx.db, paths, options.logSink);
  }
  return { ok: true };
}
