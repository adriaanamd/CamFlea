import { type AuthContext, getAuthContext } from "../_shared/security.ts";
import { createEndpoint } from "../_shared/http.ts";
import { listMessagesWithSignedUrls } from "../_domains/messaging/service.ts";

export type MessagesListDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
};

const defaultDeps: MessagesListDeps = { getAuthContext };

export function createMessagesListHandler(deps: MessagesListDeps = defaultDeps) {
  return createEndpoint(["GET"], "messages-list", async (req) => {
    const ctx = await deps.getAuthContext(req);
    const peer = new URL(req.url).searchParams.get("participantId");
    return await listMessagesWithSignedUrls(ctx, peer);
  });
}
