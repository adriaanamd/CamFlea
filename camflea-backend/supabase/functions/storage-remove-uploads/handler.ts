import { type AuthContext, getAuthContext } from "../_shared/security.ts";
import { createEndpoint } from "../_shared/http.ts";
import { parseJsonBody } from "../_shared/validation.ts";
import { removeOwnedUploads } from "../_domains/storage/service.ts";

export type StorageRemoveUploadsDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
};

const defaultDeps: StorageRemoveUploadsDeps = { getAuthContext };

export function createStorageRemoveUploadsHandler(deps: StorageRemoveUploadsDeps = defaultDeps) {
  return createEndpoint(["POST"], "storage-remove-uploads", async (req) => {
    const ctx = await deps.getAuthContext(req);
    const body = await parseJsonBody(req);
    return await removeOwnedUploads(ctx, body);
  });
}
