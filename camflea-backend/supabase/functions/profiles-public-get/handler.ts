import { getAuthContext } from "../_shared/security.ts";
import { createEndpoint } from "../_shared/http.ts";
import { getPublicStudentProfile } from "../_domains/profiles/service.ts";

export type ProfilesPublicGetDeps = {
  getAuthContext(req: Request): ReturnType<typeof getAuthContext>;
};

const defaultDeps: ProfilesPublicGetDeps = { getAuthContext };

export function createProfilesPublicGetHandler(
  deps: ProfilesPublicGetDeps = defaultDeps,
) {
  return createEndpoint(["GET"], "profiles-public-get", async (req) => {
    const ctx = await deps.getAuthContext(req);
    const id = new URL(req.url).searchParams.get("id");
    return await getPublicStudentProfile(ctx, id);
  });
}
