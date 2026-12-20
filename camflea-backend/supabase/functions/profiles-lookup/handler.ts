import { createRequestClient } from "../_shared/client.ts";
import { createEndpoint } from "../_shared/endpoint.ts";
import { parseJsonBody, profilesByIds, strList } from "../_shared/validation.ts";

export type ProfilesLookupDeps = {
  createClient(req: Request): ReturnType<typeof createRequestClient>;
};

const defaultDeps: ProfilesLookupDeps = { createClient: createRequestClient };

export function createProfilesLookupHandler(deps: ProfilesLookupDeps = defaultDeps) {
  return createEndpoint(["GET", "POST"], "profiles-lookup", async (req) => {
    const db = deps.createClient(req);
    const ids =
      req.method === "GET"
        ? (new URL(req.url).searchParams.get("ids") ?? "")
            .split(",")
            .map((id) => id.trim())
            .filter(Boolean)
            .slice(0, 100)
        : strList(await parseJsonBody(req), "ids");

    if (!ids.length) return {};

    const rows = await profilesByIds<{
      user_id: string;
      first_name: string;
      last_name: string;
    }>(db, ids, "user_id,first_name,last_name");

    return Object.fromEntries(
      rows.map((p) => [p.user_id, `${p.first_name} ${p.last_name}`.trim()]),
    );
  });
}
