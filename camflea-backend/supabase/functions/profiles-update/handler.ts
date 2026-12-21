import { type AuthContext, getAuthContext, requireUser } from "../_shared/security.ts";
import { createEndpoint } from "../_shared/http.ts";
import { updateOwnProfile } from "../_domains/profiles/service.ts";

export type ProfilesUpdateDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
};

const defaultDeps: ProfilesUpdateDeps = { getAuthContext };

export function createProfilesUpdateHandler(deps: ProfilesUpdateDeps = defaultDeps) {
  return createEndpoint(["POST"], "profiles-update", async (req) => {
    const ctx = await deps.getAuthContext(req);
    requireUser(ctx);
    const body = Object.fromEntries(await req.formData());
    return await updateOwnProfile(ctx, body);
  });
}
