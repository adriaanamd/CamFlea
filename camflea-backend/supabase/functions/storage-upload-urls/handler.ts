import { type AuthContext, getAuthContext } from "../_shared/security.ts";
import { createEndpoint } from "../_shared/http.ts";
import { parseJsonBody } from "../_shared/validation.ts";
import { createUploadUrls } from "../_domains/storage/service.ts";

export type StorageUploadUrlsDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
};

const defaultDeps: StorageUploadUrlsDeps = { getAuthContext };

export function createStorageUploadUrlsHandler(deps: StorageUploadUrlsDeps = defaultDeps) {
  return createEndpoint(["POST"], "storage-upload-urls", async (req) => {
    const ctx = await deps.getAuthContext(req);
    const body = await parseJsonBody(req);
    return await createUploadUrls(ctx, body);
  });
}
