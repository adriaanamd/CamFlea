import { type AuthContext, getAuthContext, requireUser } from "../_shared/client.ts";
import { createEndpoint } from "../_shared/endpoint.ts";
import { LISTING_BUCKET, parseJsonBody, strList } from "../_shared/validation.ts";

export type StorageRemoveUploadsDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
};

const defaultDeps: StorageRemoveUploadsDeps = { getAuthContext };

export function createStorageRemoveUploadsHandler(
  deps: StorageRemoveUploadsDeps = defaultDeps,
) {
  return createEndpoint(["POST"], "storage-remove-uploads", async (req) => {
    const ctx = await deps.getAuthContext(req);
    const user = requireUser(ctx);
    const body = await parseJsonBody(req);

    const paths = strList(body, "paths", 5).filter((p) => p.startsWith(`${user.id}/`));
    if (paths.length) {
      await ctx.db.storage.from(LISTING_BUCKET).remove(paths);
    }

    return { ok: true };
  });
}
