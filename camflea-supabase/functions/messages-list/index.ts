import { ApiError, getAuthContext, requireUser, unwrap } from "../_shared/client.ts";
import { createEndpoint } from "../_shared/endpoint.ts";
import { MESSAGE_PROJECTION } from "../_shared/validation.ts";

Deno.serve(createEndpoint(["GET"], "messages-list", async (req) => {
  const ctx = await getAuthContext(req);
  const { id } = requireUser(ctx);
  const peer = new URL(req.url).searchParams.get("participantId");
  if (peer && !/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(peer)) {
    throw new ApiError("Invalid participant.");
  }

  const messages = [];
  const size = 500;
  for (let offset = 0; ; offset += size) {
    const filter = peer
      ? `and(sender_id.eq.${id},recipient_id.eq.${peer}),and(sender_id.eq.${peer},recipient_id.eq.${id})`
      : `sender_id.eq.${id},recipient_id.eq.${id}`;
    const page = unwrap(await ctx.db.from("marketplace_messages").select(MESSAGE_PROJECTION)
      .or(filter).order("created_at").order("id").range(offset, offset + size - 1)) ?? [];
    messages.push(...page);
    if (page.length < size) break;
  }

  const prefix = "message-photos/";
  const paths = [...new Set<string>(messages.flatMap((m) =>
    (m.attachments ?? []).filter((p: string) => p.startsWith(prefix))
      .map((p: string) => p.slice(prefix.length))
  ))];
  const urls = new Map<string, string>();
  const chunks = [];
  for (let i = 0; i < paths.length; i += 100) chunks.push(paths.slice(i, i + 100));
  const signed = await Promise.all(
    chunks.map((chunk) => ctx.db.storage.from("message-photos").createSignedUrls(chunk, 3600)),
  );
  for (const { data } of signed) {
    for (const file of data ?? []) {
      if (file.path && file.signedUrl) urls.set(prefix + file.path, file.signedUrl);
    }
  }
  return messages.map((m) => ({
    ...m,
    attachments: (m.attachments ?? []).map((path: string) => urls.get(path) ?? ""),
  }));
}));
