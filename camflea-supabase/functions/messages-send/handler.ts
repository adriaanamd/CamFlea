import {
  type AuthContext,
  getAuthContext,
  requireUser,
  unwrap,
} from "../_shared/client.ts";
import { createEndpoint } from "../_shared/endpoint.ts";
import { optStr, parseJsonBody, str } from "../_shared/validation.ts";

export type MessagesSendDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
};

const defaultDeps: MessagesSendDeps = { getAuthContext };

export function createMessagesSendHandler(
  deps: MessagesSendDeps = defaultDeps,
) {
  return createEndpoint(["POST"], "messages-send", async (req) => {
    const ctx = await deps.getAuthContext(req);
    requireUser(ctx);
    const body = await parseJsonBody(req);

    unwrap(
      await ctx.db.rpc("marketplace_send_message", {
        _recipient_id: str(body, "recipientId", 64),
        _listing_id: optStr(body, "listingId", 64),
        _body: str(body, "body", 2000),
        _attachments: [],
      }),
    );
    return { ok: true };
  });
}
