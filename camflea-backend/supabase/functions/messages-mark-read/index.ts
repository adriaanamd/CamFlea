import { getAuthContext, requireUser, unwrap } from "../_shared/client.ts";
import { createEndpoint } from "../_shared/endpoint.ts";
import { parseJsonBody, str } from "../_shared/validation.ts";

Deno.serve(createEndpoint(["POST"], "messages-mark-read", async (req) => {
  const ctx = await getAuthContext(req);
  requireUser(ctx);
  const body = await parseJsonBody(req);
  return unwrap(await ctx.db.rpc("marketplace_mark_thread_read", {
    _sender_id: str(body, "senderId", 64),
    _listing_id: null,
  }));
}));
