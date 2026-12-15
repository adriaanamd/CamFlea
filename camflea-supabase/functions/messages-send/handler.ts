import {
  ApiError,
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
    const user = requireUser(ctx);
    const multipart = req.headers.get("content-type")?.startsWith(
      "multipart/form-data",
    );
    const body = multipart
      ? Object.fromEntries(await req.formData())
      : await parseJsonBody(req);
    const recipient = str(body, "recipientId", 64);
    const listing = optStr(body, "listingId", 64);
    const content = str(body, "body", 2000);
    const attachments: string[] = [];
    if (multipart) {
      const photo = body["photo"];
      if (
        !(photo instanceof File) || !photo.size || photo.size > 5242880 ||
        !["image/jpeg", "image/webp", "image/png"].includes(photo.type)
      ) {
        throw new ApiError("Invalid photo.");
      }
      const path = user.id + "/" + crypto.randomUUID() + "." +
        photo.type.slice(6);
      unwrap(
        await ctx.db.storage.from("message-photos").upload(path, photo, {
          contentType: photo.type,
        }),
      );
      attachments.push("message-photos/" + path);
    }
    unwrap(
      await ctx.db.rpc("marketplace_send_message", {
        _recipient_id: recipient,
        _listing_id: listing,
        _body: content,
        _attachments: attachments,
      }),
    );
    return { ok: true };
  });
}
