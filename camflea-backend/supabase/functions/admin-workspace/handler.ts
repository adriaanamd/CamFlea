import { type AuthContext, getAuthContext } from "../_shared/security.ts";
import { createEndpoint } from "../_shared/http.ts";
import { parseJsonBody } from "../_shared/validation.ts";
import { getAdminWorkspaceData, performAdminAction } from "../_domains/moderation/service.ts";

export type AdminWorkspaceDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
};

const defaultDeps: AdminWorkspaceDeps = { getAuthContext };

export function createAdminWorkspaceHandler(deps: AdminWorkspaceDeps = defaultDeps) {
  return createEndpoint(["GET", "POST"], "admin-workspace", async (req) => {
    const ctx = await deps.getAuthContext(req);
    if (req.method === "GET") {
      return await getAdminWorkspaceData(ctx);
    }
    const body = await parseJsonBody(req);
    return await performAdminAction(ctx, body);
  });
}
