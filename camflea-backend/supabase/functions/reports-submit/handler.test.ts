import { createReportsSubmitHandler } from "./handler.ts";

const reporterId = "00000000-0000-4000-8000-000000000001";
const sellerId = "00000000-0000-4000-8000-000000000002";
const listingId = "00000000-0000-4000-8000-000000000003";

function assertEqual(actual: unknown, expected: unknown) {
  if (actual !== expected) {
    throw new Error(
      `Expected ${JSON.stringify(expected)}, received ${JSON.stringify(actual)}.`,
    );
  }
}

function createDeps(user: { id: string } | null = { id: reporterId }) {
  const inserted: Record<string, unknown>[] = [];
  const uploads: string[] = [];
  const removed: string[][] = [];
  const db = {
    from(table: string) {
      if (table === "marketplace_listings") {
        return {
          select() {
            return {
              eq() {
                return {
                  maybeSingle: () =>
                    Promise.resolve({
                      data: { seller_id: sellerId },
                      error: null,
                    }),
                };
              },
            };
          },
        };
      }
      return {
        insert(values: Record<string, unknown>) {
          inserted.push(values);
          return Promise.resolve({ data: null, error: null });
        },
      };
    },
    storage: {
      from() {
        return {
          upload(path: string) {
            uploads.push(path);
            return Promise.resolve({ data: { path }, error: null });
          },
          remove(paths: string[]) {
            removed.push(paths);
            return Promise.resolve({ data: paths, error: null });
          },
        };
      },
    },
  };
  return {
    inserted,
    uploads,
    removed,
    handler: createReportsSubmitHandler({
      getAuthContext: () => Promise.resolve({ db, user }) as never,
    }),
  };
}

function postJson(body: Record<string, unknown>) {
  return new Request("https://camflea.test/reports-submit", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

Deno.test(
  "reports-submit rejects signed-out callers before accessing report data",
  async () => {
    const { handler, inserted } = createDeps(null);
    const response = await handler(
      postJson({ listingId, reportedUserId: sellerId, reason: "Other" }),
    );
    assertEqual(response.status, 401);
    assertEqual(inserted.length, 0);
  },
);

Deno.test("reports-submit rejects self-reports", async () => {
  const { handler, inserted } = createDeps();
  const response = await handler(
    postJson({ listingId, reportedUserId: reporterId, reason: "Other" }),
  );
  assertEqual(response.status, 400);
  assertEqual(inserted.length, 0);
});

Deno.test(
  "reports-submit validates evidence bytes and records valid uploads",
  async () => {
    const invalidForm = new FormData();
    invalidForm.set("listingId", listingId);
    invalidForm.set("reportedUserId", sellerId);
    invalidForm.set("reason", "Other");
    invalidForm.append(
      "files",
      new File(["not an image"], "proof.jpg", { type: "image/jpeg" }),
    );
    const invalid = await createDeps().handler(
      new Request("https://camflea.test/reports-submit", {
        method: "POST",
        body: invalidForm,
      }),
    );
    assertEqual(invalid.status, 400);

    const { handler, inserted, uploads } = createDeps();
    const form = new FormData();
    form.set("listingId", listingId);
    form.set("reportedUserId", sellerId);
    form.set("reason", "Other");
    form.set("details", "  Evidence attached.  ");
    form.append(
      "files",
      new File([new Uint8Array([0xff, 0xd8, 0xff, 0xd9])], "proof.jpg", {
        type: "image/jpeg",
      }),
    );
    const response = await handler(
      new Request("https://camflea.test/reports-submit", {
        method: "POST",
        body: form,
      }),
    );
    assertEqual(response.status, 200);
    assertEqual(uploads.length, 1);
    assertEqual(uploads[0].startsWith(`${reporterId}/`), true);
    assertEqual((inserted[0].attachments as string[]).length, 1);
    assertEqual(inserted[0].details, "Evidence attached.");
  },
);
