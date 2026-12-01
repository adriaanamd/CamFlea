import { type AuthContext, getAuthContext, requireUser, unwrap } from "../_shared/client.ts";
import { createEndpoint } from "../_shared/endpoint.ts";
import { optStr, parseJsonBody, str } from "../_shared/validation.ts";

export type MessagesSendDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
};

const defaultDeps: MessagesSendDeps = { getAuthContext };

export function createMessagesSendHandler(deps: MessagesSendDeps = defaultDeps) {
  return createEndpoint(["POST"], "messages-send", async (req) => {
    const ctx = await deps.getAuthContext(req);
    const user = requireUser(ctx);
    const body = await parseJsonBody(req);

    unwrap(
      await ctx.db.from("marketplace_messages").insert({
        sender_id: user.id,
        recipient_id: str(body, "recipientId", 64),
        listing_id: optStr(body, "listingId", 64),
        body: str(body, "body", 2000),
      }),
    );
    return { ok: true };
  });
}
