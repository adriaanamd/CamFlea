import { type AuthContext, getAuthContext } from "../_shared/security.ts";
import { createEndpoint } from "../_shared/http.ts";
import { parseJsonBody } from "../_shared/validation.ts";
import { sendMessageWithAttachments } from "../_domains/messaging/service.ts";

export type MessagesSendDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
};

const defaultDeps: MessagesSendDeps = { getAuthContext };

export function createMessagesSendHandler(deps: MessagesSendDeps = defaultDeps) {
  return createEndpoint(["POST"], "messages-send", async (req) => {
    const ctx = await deps.getAuthContext(req);
    const multipart = req.headers.get("content-type")?.toLowerCase().startsWith(
      "multipart/form-data",
    );
    const form = multipart ? await req.formData() : null;
    const body = form ? Object.fromEntries(form.entries()) : await parseJsonBody(req);
    const files = form
      ? (form.getAll("photos").length ? form.getAll("photos") : form.getAll("photo"))
        .filter((file): file is File => file instanceof File)
      : [];
    return await sendMessageWithAttachments(ctx, body, files);
  });
}
