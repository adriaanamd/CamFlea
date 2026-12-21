import { type AuthContext, getAuthContext } from "../_shared/security.ts";
import { createEndpoint } from "../_shared/http.ts";
import { parseJsonBody } from "../_shared/validation.ts";
import { markNotificationsRead } from "../_domains/notifications/service.ts";

export type NotificationsReadDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
};

const defaultDeps: NotificationsReadDeps = { getAuthContext };

export function createNotificationsReadHandler(
  deps: NotificationsReadDeps = defaultDeps,
) {
  return createEndpoint(["POST"], "notifications-read", async (req) => {
    const ctx = await deps.getAuthContext(req);
    const body = await parseJsonBody(req);
    return await markNotificationsRead(ctx, body);
  });
}
