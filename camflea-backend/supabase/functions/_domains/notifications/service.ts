import { type AuthContext, requireUser, unwrap } from "../../_shared/security.ts";
import { type Body, str } from "../../_shared/validation.ts";

export async function markNotificationsRead(ctx: AuthContext, body: Body): Promise<{ ok: true }> {
  requireUser(ctx);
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
}
