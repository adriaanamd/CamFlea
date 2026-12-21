import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { logWarn } from "../../_shared/logging.ts";
import { MESSAGE_PHOTOS_BUCKET, MESSAGE_PROJECTION } from "../../_shared/projections.ts";
import { unwrap } from "../../_shared/security.ts";

export type MessageRow = {
  id: string;
  attachments?: string[] | null;
  [key: string]: unknown;
};

export const MESSAGE_PAGE_SIZE = 500;
export const MAX_MESSAGE_PAGES = 20;

export async function fetchMessagePages(
  db: SupabaseClient,
  userId: string,
  peerId: string | null,
): Promise<MessageRow[]> {
  const messages: MessageRow[] = [];
  const filter = peerId
    ? `and(sender_id.eq.${userId},recipient_id.eq.${peerId}),and(sender_id.eq.${peerId},recipient_id.eq.${userId})`
    : `sender_id.eq.${userId},recipient_id.eq.${userId}`;

  for (let pageIndex = 0; pageIndex < MAX_MESSAGE_PAGES; pageIndex += 1) {
    const offset = pageIndex * MESSAGE_PAGE_SIZE;
    const page = (unwrap(
      await db
        .from("marketplace_messages")
        .select(MESSAGE_PROJECTION)
        .or(filter)
        .order("created_at")
        .order("id")
        .range(offset, offset + MESSAGE_PAGE_SIZE - 1),
    ) ?? []) as MessageRow[];
    messages.push(...page);
    if (page.length < MESSAGE_PAGE_SIZE) break;
  }
  return messages;
}

export async function signMessageAttachments(
  db: SupabaseClient,
  paths: string[],
  logSink?: (line: string) => void,
): Promise<Map<string, string>> {
  const prefix = `${MESSAGE_PHOTOS_BUCKET}/`;
  const urls = new Map<string, string>();
  const chunks: string[][] = [];
  for (let i = 0; i < paths.length; i += 100) chunks.push(paths.slice(i, i + 100));

  const signed = await Promise.all(
    chunks.map((chunk) =>
      db.storage.from(MESSAGE_PHOTOS_BUCKET).createSignedUrls(chunk, 3600)
    ),
  );
  for (const { data, error } of signed) {
    if (error) {
      logWarn("messages-list", "failed to sign message attachment chunk", {
        error: error.message,
      }, logSink);
    }
    for (const file of data ?? []) {
      if (file.path && file.signedUrl) urls.set(prefix + file.path, file.signedUrl);
    }
  }
  return urls;
}

export async function uploadMessagePhotos(
  db: SupabaseClient,
  userId: string,
  files: File[],
  logSink?: (line: string) => void,
): Promise<string[]> {
  if (!files.length) return [];
  const bucket = db.storage.from(MESSAGE_PHOTOS_BUCKET);
  const targets = files.map((file) => ({
    file,
    path: `${userId}/${crypto.randomUUID()}.${file.type.slice(6)}`,
  }));
  const uploaded: string[] = [];
  const settled = await Promise.allSettled(
    targets.map(({ file, path }) =>
      bucket.upload(path, file, { contentType: file.type }).then((result) => ({ path, result }))
    ),
  );

  let firstError: unknown = null;
  for (const outcome of settled) {
    if (outcome.status === "fulfilled") {
      if (outcome.value.result.error) {
        if (!firstError) firstError = outcome.value.result.error;
      } else {
        uploaded.push(outcome.value.path);
      }
    } else if (!firstError) {
      firstError = outcome.reason;
    }
  }

  if (firstError) {
    await removeMessagePhotosSafely(db, uploaded, logSink);
    unwrap({ data: null, error: firstError as { message: string } });
  }
  return uploaded;
}

export async function removeMessagePhotosSafely(
  db: SupabaseClient,
  paths: string[],
  logSink?: (line: string) => void,
): Promise<void> {
  if (!paths.length) return;
  try {
    const { error } = await db.storage.from(MESSAGE_PHOTOS_BUCKET).remove(paths);
    if (error) {
      logWarn("messages-send", "storage cleanup failed", {
        count: paths.length,
        error: error.message,
      }, logSink);
    }
  } catch (error) {
    logWarn("messages-send", "storage cleanup threw", {
      count: paths.length,
      error: error instanceof Error ? error.message : String(error),
    }, logSink);
  }
}

export async function rpcSendMessage(
  db: SupabaseClient,
  params: {
    recipientId: string;
    listingId: string | null;
    body: string;
    attachments: string[];
  },
): Promise<void> {
  unwrap(
    await db.rpc("marketplace_send_message", {
      _recipient_id: params.recipientId,
      _listing_id: params.listingId,
      _body: params.body,
      _attachments: params.attachments,
    }),
  );
}

export async function rpcMarkThreadRead(db: SupabaseClient, senderId: string): Promise<unknown> {
  return unwrap(
    await db.rpc("marketplace_mark_thread_read", {
      _sender_id: senderId,
      _listing_id: null,
    }),
  );
}
