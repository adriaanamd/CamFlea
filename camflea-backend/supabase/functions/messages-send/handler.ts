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

const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

async function hasImageSignature(file: File) {
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (file.type === "image/jpeg") {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (file.type === "image/png") {
    return bytes.length >= 8 &&
      bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e &&
      bytes[3] === 0x47 && bytes[4] === 0x0d && bytes[5] === 0x0a &&
      bytes[6] === 0x1a && bytes[7] === 0x0a;
  }
  return file.type === "image/webp" &&
    new TextDecoder().decode(bytes.slice(0, 4)) === "RIFF" &&
    new TextDecoder().decode(bytes.slice(8, 12)) === "WEBP";
}

export function createMessagesSendHandler(
  deps: MessagesSendDeps = defaultDeps,
) {
  return createEndpoint(["POST"], "messages-send", async (req) => {
    const ctx = await deps.getAuthContext(req);
    const user = requireUser(ctx);
    const multipart = req.headers.get("content-type")?.startsWith(
      "multipart/form-data",
    );
    const form = multipart ? await req.formData() : null;
    const body = form ? Object.fromEntries(form.entries()) : await parseJsonBody(req);
    const recipient = str(body, "recipientId", 64);
    const listing = optStr(body, "listingId", 64);
    const content = str(body, "body", 2000);
    const attachments: string[] = [];
    const files = multipart
      ? (form!.getAll("photos").length ? form!.getAll("photos") : form!.getAll("photo"))
        .filter((file): file is File => file instanceof File)
      : [];
    if (files.length > 5) throw new ApiError("Attach up to five photos.");
    const uploadedPaths: string[] = [];
    try {
      for (const photo of files) {
        if (
          !photo.size || photo.size > 5242880 || !IMAGE_TYPES.has(photo.type) ||
          !(await hasImageSignature(photo))
        ) throw new ApiError("Choose JPEG, PNG, or WebP photos up to 5 MB each.");
      }
      const paths = files.map((photo) =>
        user.id + "/" + crypto.randomUUID() + "." + photo.type.slice(6)
      );
      uploadedPaths.push(...paths);
      const uploads = await Promise.all(
        files.map((photo, i) =>
          ctx.db.storage.from("message-photos").upload(paths[i], photo, {
            contentType: photo.type,
          })
        ),
      );
      uploads.forEach((result) => unwrap(result));
      paths.forEach((path) => attachments.push("message-photos/" + path));
      unwrap(
        await ctx.db.rpc("marketplace_send_message", {
          _recipient_id: recipient,
          _listing_id: listing,
          _body: content,
          _attachments: attachments,
        }),
      );
    } catch (error) {
      if (uploadedPaths.length) {
        await ctx.db.storage.from("message-photos").remove(uploadedPaths).catch(() => undefined);
      }
      throw error;
    }
    return { ok: true };
  });
}
