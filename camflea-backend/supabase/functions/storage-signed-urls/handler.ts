import { createRequestClient, unwrap } from "../_shared/client.ts";
import { createEndpoint } from "../_shared/endpoint.ts";
import { LISTING_BUCKET, parseJsonBody, strList } from "../_shared/validation.ts";

export type StorageSignedUrlsDeps = {
  createClient(req: Request): ReturnType<typeof createRequestClient>;
};

const defaultDeps: StorageSignedUrlsDeps = { createClient: createRequestClient };

export function createStorageSignedUrlsHandler(
  deps: StorageSignedUrlsDeps = defaultDeps,
) {
  return createEndpoint(["POST"], "storage-signed-urls", async (req) => {
    const db = deps.createClient(req);
    const body = await parseJsonBody(req);
    const paths = strList(body, "paths", 50).filter((p) => !/^https?:\/\//i.test(p));
    if (!paths.length) return {};

    const rows =
      unwrap(await db.storage.from(LISTING_BUCKET).createSignedUrls(paths, 3600)) ?? [];

    return Object.fromEntries(
      rows
        .filter((r: { signedUrl: string | null }) => Boolean(r.signedUrl))
        .map((r: { path: string; signedUrl: string }) => [r.path, r.signedUrl]),
    );
  });
}
