import { ApiError } from "../../_shared/http.ts";
import {
  detectImageExtension,
  IMAGE_MIME_TYPES,
  isUuid,
  MAX_IMAGE_BYTES,
} from "../../_shared/media.ts";
import { MESSAGE_PHOTOS_BUCKET } from "../../_shared/projections.ts";
import { type AuthContext, requireUser } from "../../_shared/security.ts";
import { type Body, optStr, str } from "../../_shared/validation.ts";
import {
  fetchMessagePages,
  removeMessagePhotosSafely,
  rpcMarkThreadRead,
  rpcSendMessage,
  signMessageAttachments,
  uploadMessagePhotos,
} from "./repository.ts";

export type MessagingServiceOptions = {
  logSink?: (line: string) => void;
};

export async function listMessagesWithSignedUrls(
  ctx: AuthContext,
  peer: string | null,
  options: MessagingServiceOptions = {},
) {
  const { id } = requireUser(ctx);
  if (peer && !isUuid(peer)) {
    throw new ApiError("Invalid participant.");
  }

  const messages = await fetchMessagePages(ctx.db, id, peer);
  const prefix = `${MESSAGE_PHOTOS_BUCKET}/`;
  const paths = [
    ...new Set<string>(
      messages.flatMap((m) =>
        (m.attachments ?? [])
          .filter((p) => p.startsWith(prefix))
          .map((p) => p.slice(prefix.length))
      ),
    ),
  ];
  const urls = paths.length
    ? await signMessageAttachments(ctx.db, paths, options.logSink)
    : new Map<string, string>();

  return messages.map((m) => ({
    ...m,
    attachments: (m.attachments ?? []).map((path) => urls.get(path) ?? ""),
  }));
}

export async function markThreadRead(ctx: AuthContext, body: Body) {
  requireUser(ctx);
  return await rpcMarkThreadRead(ctx.db, str(body, "senderId", 64));
}

export async function sendMessageWithAttachments(
  ctx: AuthContext,
  body: Body,
  files: File[],
  options: MessagingServiceOptions = {},
): Promise<{ ok: true }> {
  const user = requireUser(ctx);
  const recipientId = str(body, "recipientId", 64);
  const listingId = optStr(body, "listingId", 64);
  const content = str(body, "body", 2000);
  if (files.length > 5) throw new ApiError("Attach up to five photos.");

  for (const photo of files) {
    if (
      !photo.size ||
      photo.size > MAX_IMAGE_BYTES ||
      !IMAGE_MIME_TYPES.has(photo.type) ||
      !(await detectImageExtension(photo))
    ) {
      throw new ApiError("Choose JPEG, PNG, or WebP photos up to 5 MB each.");
    }
  }

  const uploadedPaths = await uploadMessagePhotos(ctx.db, user.id, files, options.logSink);
  try {
    await rpcSendMessage(ctx.db, {
      recipientId,
      listingId,
      body: content,
      attachments: uploadedPaths.map((path) => `${MESSAGE_PHOTOS_BUCKET}/${path}`),
    });
  } catch (error) {
    await removeMessagePhotosSafely(ctx.db, uploadedPaths, options.logSink);
    throw error;
  }
  return { ok: true };
}
