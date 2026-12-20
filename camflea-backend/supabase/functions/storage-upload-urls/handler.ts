import { ApiError, type AuthContext, getAuthContext, requireUser } from "../_shared/client.ts";
import { createEndpoint } from "../_shared/endpoint.ts";
import { LISTING_BUCKET, parseJsonBody, str, strList } from "../_shared/validation.ts";

export type StorageUploadUrlsDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
};

const defaultDeps: StorageUploadUrlsDeps = { getAuthContext };

export function createStorageUploadUrlsHandler(
  deps: StorageUploadUrlsDeps = defaultDeps,
) {
  return createEndpoint(["POST"], "storage-upload-urls", async (req) => {
    const ctx = await deps.getAuthContext(req);
    const user = requireUser(ctx);
    const body = await parseJsonBody(req);

    const listingId = str(body, "listingId", 64);
    if (!/^[0-9a-f-]{36}$/i.test(listingId)) {
      throw new ApiError("Invalid listingId.");
    }

    const fileNames = strList(body, "fileNames", 5);
    const uploads = [];
    for (const name of fileNames) {
      const ext = name.split(".").pop()?.toLocaleLowerCase() ?? "";
      if (!/^(?:jpe?g|png|webp)$/.test(ext)) {
        throw new ApiError("Only JPEG, PNG, or WebP listing images are supported.");
      }
      const path = `${user.id}/${listingId}/${crypto.randomUUID()}.${ext}`;
      const { data, error } = await ctx.db.storage
        .from(LISTING_BUCKET)
        .createSignedUploadUrl(path);
      if (error || !data) {
        throw new ApiError(error?.message ?? "Could not prepare the upload.");
      }
      uploads.push({ path, token: data.token });
    }

    return { uploads };
  });
}
