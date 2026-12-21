import { type AuthContext, getAuthContext } from "../_shared/security.ts";
import { createEndpoint } from "../_shared/http.ts";
import { getAuthSessionSnapshot } from "../_domains/auth/service.ts";

export type AuthSessionDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
};

const defaultDeps: AuthSessionDeps = { getAuthContext };

export function createAuthSessionHandler(deps: AuthSessionDeps = defaultDeps) {
  return createEndpoint(["GET"], "auth-session", async (req) => {
    const ctx = await deps.getAuthContext(req);
    return await getAuthSessionSnapshot(ctx);
  });
}
