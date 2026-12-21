import { createMessagesSendHandler } from "./handler.ts";

const senderId = "00000000-0000-4000-8000-000000000001";
const recipientId = "00000000-0000-4000-8000-000000000002";

function assertEqual(actual: unknown, expected: unknown) {
  if (actual !== expected) {
    throw new Error(
      `Expected ${JSON.stringify(expected)}, received ${
        JSON.stringify(actual)
      }.`,
    );
  }
}

function assertDeepEqual(actual: unknown, expected: unknown) {
  const actualJson = JSON.stringify(actual);
  const expectedJson = JSON.stringify(expected);
  if (actualJson !== expectedJson) {
    throw new Error(`Expected ${expectedJson}, received ${actualJson}.`);
  }
}

function createDeps(user: { id: string } | null = { id: senderId }) {
  const rpcCalls: { name: string; args: Record<string, unknown> }[] = [];
  const directInsertCalls: unknown[] = [];
  const uploadedPaths: string[] = [];
  const removedPaths: string[][] = [];
  const db = {
    rpc(name: string, args: Record<string, unknown>) {
      rpcCalls.push({ name, args });
      return Promise.resolve({ data: "message-id", error: null });
    },
    from(table: string) {
      return {
        insert(values: unknown) {
          directInsertCalls.push({ table, values });
          return Promise.resolve({
            data: null,
            error: { message: "Direct inserts are disabled." },
          });
        },
      };
    },
    storage: {
      from() {
        return {
          upload(path: string) {
            uploadedPaths.push(path);
            return Promise.resolve({ data: { path }, error: null });
          },
          remove(paths: string[]) {
            removedPaths.push(paths);
            return Promise.resolve({ data: [], error: null });
          },
        };
      },
    },
  };
  return {
    rpcCalls,
    directInsertCalls,
    uploadedPaths,
    removedPaths,
    handler: createMessagesSendHandler({
      getAuthContext: () => Promise.resolve({ db, user }) as never,
    }),
  };
}

function postMessage(body: Record<string, unknown>) {
  return new Request("https://camflea.test/messages-send", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

Deno.test("messages-send uses the guarded RPC and ignores a forged sender ID", async () => {
  const { rpcCalls, directInsertCalls, handler } = createDeps();

  const response = await handler(
    postMessage({
      recipientId,
      body: "  Hello  ",
      senderId: "00000000-0000-4000-8000-000000000099",
    }),
  );

  assertEqual(response.status, 200);
  assertDeepEqual(rpcCalls, [
    {
      name: "marketplace_send_message",
      args: {
        _recipient_id: recipientId,
        _listing_id: null,
        _body: "Hello",
        _attachments: [],
      },
    },
  ]);
  assertDeepEqual(directInsertCalls, []);
});

Deno.test("messages-send rejects a signed-out caller before calling the RPC", async () => {
  const { rpcCalls, handler } = createDeps(null);

  const response = await handler(postMessage({ recipientId, body: "Hello" }));

  assertEqual(response.status, 401);
  assertDeepEqual(rpcCalls, []);
});

Deno.test("messages-send accepts multiple signed image attachments through the guarded RPC", async () => {
  const { rpcCalls, uploadedPaths, removedPaths, handler } = createDeps();
  const form = new FormData();
  form.set("recipientId", recipientId);
  form.set("body", "Photos");
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  form.append("photos", new File([png], "one.png", { type: "image/png" }));
  form.append("photos", new File([png], "two.png", { type: "image/png" }));

  const response = await handler(new Request("https://camflea.test/messages-send", {
    method: "POST",
    body: form,
  }));

  assertEqual(response.status, 200);
  assertEqual(uploadedPaths.length, 2);
  assertDeepEqual(removedPaths, []);
  assertEqual(rpcCalls[0]?.args["_attachments"] instanceof Array, true);
  assertEqual((rpcCalls[0]?.args["_attachments"] as string[]).length, 2);
});
