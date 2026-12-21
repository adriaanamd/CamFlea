import {
  assertDeepEqual,
  assertEqual,
  assertThrowsAsync,
  assertTrue,
} from "../../_testing/assertions.ts";
import { createMockAuthContext, createQueryChain, TEST_PNG_BYTES } from "../../_testing/mock-db.ts";
import {
  listMessagesWithSignedUrls,
  markThreadRead,
  sendMessageWithAttachments,
} from "./service.ts";

const senderId = "00000000-0000-4000-8000-000000000001";
const peerId = "00000000-0000-4000-8000-000000000002";

Deno.test("sendMessageWithAttachments cleans up only uploaded paths on RPC failure and logs cleanup errors", async () => {
  const removed: string[][] = [];
  const logs: string[] = [];
  const uploaded: string[] = [];
  let uploadCount = 0;

  const db = {
    rpc: () => Promise.resolve({ data: null, error: { message: "rpc rejected" } }),
    storage: {
      from: () => ({
        upload: (path: string) => {
          uploadCount += 1;
          if (uploadCount === 1) {
            uploaded.push(path);
            return Promise.resolve({ data: { path }, error: null });
          }
          return Promise.resolve({ data: null, error: { message: "upload failed" } });
        },
        remove: (paths: string[]) => {
          removed.push(paths);
          return Promise.resolve({ data: null, error: { message: "cleanup failed" } });
        },
      }),
    },
  };

  await assertThrowsAsync(
    () =>
      sendMessageWithAttachments(
        createMockAuthContext(db, { user: { id: senderId } }),
        { recipientId: peerId, body: "Hi" },
        [
          new File([TEST_PNG_BYTES], "one.png", { type: "image/png" }),
          new File([TEST_PNG_BYTES], "two.png", { type: "image/png" }),
        ],
        { logSink: (line) => logs.push(line) },
      ),
    "upload failed",
  );

  assertEqual(removed.length, 1);
  assertDeepEqual(removed[0], uploaded);
  assertEqual(logs.length, 1);
  assertTrue(logs[0]!.includes("cleanup"), "Must log storage cleanup failure safely.");
});

Deno.test("sendMessageWithAttachments rejects invalid WebP bytes shorter than 12 bytes", async () => {
  const db = {
    rpc: () => {
      throw new Error("Should not call RPC");
    },
    storage: {
      from: () => ({
        upload: () => {
          throw new Error("Should not upload");
        },
      }),
    },
  };
  await assertThrowsAsync(
    () =>
      sendMessageWithAttachments(
        createMockAuthContext(db, { user: { id: senderId } }),
        { recipientId: peerId, body: "Hi" },
        [new File(["RIFF"], "short.webp", { type: "image/webp" })],
      ),
    "Choose JPEG, PNG, or WebP photos up to 5 MB each.",
  );
});

Deno.test("listMessagesWithSignedUrls validates participant UUID and logs signing errors safely", async () => {
  const logs: string[] = [];
  const db = {
    from: () =>
      createQueryChain({
        data: [{ id: "m1", attachments: ["message-photos/u1/a.png"] }],
        error: null,
      }),
    storage: {
      from: () => ({
        createSignedUrls: () => Promise.resolve({ data: null, error: { message: "sign error" } }),
      }),
    },
  };
  const ctx = createMockAuthContext(db, { user: { id: senderId } });
  await assertThrowsAsync(
    () => listMessagesWithSignedUrls(ctx, "bad-uuid"),
    "Invalid participant.",
  );

  const messages = await listMessagesWithSignedUrls(ctx, peerId, {
    logSink: (line) => logs.push(line),
  });
  assertEqual(messages.length, 1);
  assertDeepEqual(messages[0]!.attachments, [""]);
  assertEqual(logs.length, 1);
});

Deno.test("markThreadRead delegates to marketplace_mark_thread_read RPC", async () => {
  let seenArgs: Record<string, unknown> | null = null;
  const db = {
    rpc: (_name: string, args: Record<string, unknown>) => {
      seenArgs = args;
      return Promise.resolve({ data: 2, error: null });
    },
  };
  const count = await markThreadRead(createMockAuthContext(db), { senderId: peerId });
  assertEqual(count, 2);
  assertDeepEqual(seenArgs, { _sender_id: peerId, _listing_id: null });
});
