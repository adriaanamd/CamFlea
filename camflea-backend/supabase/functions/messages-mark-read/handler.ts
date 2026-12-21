import { type AuthContext, getAuthContext } from "../_shared/security.ts";
import { createEndpoint } from "../_shared/http.ts";
import { parseJsonBody } from "../_shared/validation.ts";
import { markThreadRead } from "../_domains/messaging/service.ts";

export type MessagesMarkReadDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
};

const defaultDeps: MessagesMarkReadDeps = { getAuthContext };

export function createMessagesMarkReadHandler(deps: MessagesMarkReadDeps = defaultDeps) {
  return createEndpoint(["POST"], "messages-mark-read", async (req) => {
    const ctx = await deps.getAuthContext(req);
    const body = await parseJsonBody(req);
    return await markThreadRead(ctx, body);
  });
}
