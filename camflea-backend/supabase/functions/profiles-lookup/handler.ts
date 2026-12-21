import { createRequestClient } from "../_shared/security.ts";
import { createEndpoint } from "../_shared/http.ts";
import { parseCsvIds, parseJsonBody, strList } from "../_shared/validation.ts";
import { lookupProfileNames } from "../_domains/profiles/service.ts";

export type ProfilesLookupDeps = {
  createClient(req: Request): ReturnType<typeof createRequestClient>;
};

const defaultDeps: ProfilesLookupDeps = { createClient: createRequestClient };

export function createProfilesLookupHandler(deps: ProfilesLookupDeps = defaultDeps) {
  return createEndpoint(["GET", "POST"], "profiles-lookup", async (req) => {
    const db = deps.createClient(req);
    const ids = req.method === "GET"
      ? parseCsvIds(new URL(req.url).searchParams.get("ids"), 100)
      : strList(await parseJsonBody(req), "ids");
    return await lookupProfileNames(db, ids);
  });
}
