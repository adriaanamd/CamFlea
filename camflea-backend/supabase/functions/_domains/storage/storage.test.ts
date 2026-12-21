import { assertDeepEqual, assertEqual, assertThrowsAsync } from "../../_testing/assertions.ts";
import { createMockAuthContext } from "../../_testing/mock-db.ts";
import { createSignedListingUrls, createUploadUrls, removeOwnedUploads } from "./service.ts";

const userId = "00000000-0000-4000-8000-000000000001";
const listingId = "00000000-0000-4000-8000-000000000002";

Deno.test("createUploadUrls rejects 36-hyphen UUID and unsupported extensions", async () => {
  const db = {
    storage: {
      from: () => ({
        createSignedUploadUrl: () => Promise.resolve({ data: { token: "tok" }, error: null }),
      }),
    },
  };
  const ctx = createMockAuthContext(db, { user: { id: userId } });
  await assertThrowsAsync(
    () => createUploadUrls(ctx, { listingId: "-".repeat(36), fileNames: ["a.jpg"] }),
    "Invalid listingId.",
  );
  await assertThrowsAsync(
    () => createUploadUrls(ctx, { listingId, fileNames: ["shell.svg"] }),
    "Only JPEG, PNG, or WebP listing images are supported.",
  );
  const ok = await createUploadUrls(ctx, { listingId, fileNames: ["photo.jpeg"] });
  assertEqual(ok.uploads.length, 1);
  assertEqual(ok.uploads[0]!.token, "tok");
});

Deno.test("removeOwnedUploads drops foreign and traversal paths and logs remove errors", async () => {
  const removed: string[][] = [];
  const logs: string[] = [];
  const db = {
    storage: {
      from: () => ({
        remove: (paths: string[]) => {
          removed.push(paths);
          return Promise.resolve({ data: null, error: { message: "boom" } });
        },
      }),
    },
  };
  await removeOwnedUploads(
    createMockAuthContext(db, { user: { id: userId } }),
    {
      paths: [
        `${userId}/${listingId}/ok.jpg`,
        `${userId}/../other/evil.jpg`,
        `other-user/secret.jpg`,
        `${userId}/a\\b.jpg`,
      ],
    },
    { logSink: (line) => logs.push(line) },
  );
  assertDeepEqual(removed, [[`${userId}/${listingId}/ok.jpg`]]);
  assertEqual(logs.length, 1);
});

Deno.test("createSignedListingUrls filters external http URLs", async () => {
  const db = {
    storage: {
      from: () => ({
        createSignedUrls: (paths: string[]) =>
          Promise.resolve({
            data: paths.map((path) => ({ path, signedUrl: `https://signed.test/${path}` })),
            error: null,
          }),
      }),
    },
  };
  const result = await createSignedListingUrls(db as never, {
    paths: ["https://external.test/img.jpg", "u1/l1/a.jpg"],
  });
  assertDeepEqual(result, { "u1/l1/a.jpg": "https://signed.test/u1/l1/a.jpg" });
});
