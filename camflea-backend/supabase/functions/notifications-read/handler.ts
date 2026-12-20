import { type AuthContext, getAuthContext, requireUser, unwrap } from "../_shared/client.ts";
import { createEndpoint } from "../_shared/endpoint.ts";
import { parseJsonBody, str } from "../_shared/validation.ts";

export type NotificationsReadDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
};

const defaultDeps: NotificationsReadDeps = { getAuthContext };

export function createNotificationsReadHandler(
  deps: NotificationsReadDeps = defaultDeps,
) {
  return createEndpoint(["POST"], "notifications-read", async (req) => {
    const ctx = await deps.getAuthContext(req);
    requireUser(ctx);
    const body = await parseJsonBody(req);

    if (body["all"] === true) {
      unwrap(await ctx.db.rpc("marketplace_mark_all_notifications_read"));
    } else {
      unwrap(
        await ctx.db.rpc("marketplace_mark_notification_read", {
          _notification_id: str(body, "id", 64),
        }),
      );
    }
    return { ok: true };
  });
}
