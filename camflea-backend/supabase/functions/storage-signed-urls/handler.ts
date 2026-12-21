import { createRequestClient } from "../_shared/security.ts";
import { createEndpoint } from "../_shared/http.ts";
import { parseJsonBody } from "../_shared/validation.ts";
import { createSignedListingUrls } from "../_domains/storage/service.ts";

export type StorageSignedUrlsDeps = {
  createClient(req: Request): ReturnType<typeof createRequestClient>;
};

const defaultDeps: StorageSignedUrlsDeps = { createClient: createRequestClient };

export function createStorageSignedUrlsHandler(deps: StorageSignedUrlsDeps = defaultDeps) {
  return createEndpoint(["POST"], "storage-signed-urls", async (req) => {
    const db = deps.createClient(req);
    const body = await parseJsonBody(req);
    return await createSignedListingUrls(db, body);
  });
}
