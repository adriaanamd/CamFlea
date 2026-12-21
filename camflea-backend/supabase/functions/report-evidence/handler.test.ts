import { createReportEvidenceHandler } from "./handler.ts";

const staffId = "00000000-0000-4000-8000-000000000001";
const reportId = "00000000-0000-4000-8000-000000000002";

function assertEqual(actual: unknown, expected: unknown) {
  if (actual !== expected) {
    throw new Error(
      `Expected ${JSON.stringify(expected)}, received ${JSON.stringify(actual)}.`,
    );
  }
}

function getRequest() {
  return new Request(
    `https://camflea.test/report-evidence?reportId=${reportId}`,
    { method: "GET" },
  );
}

function createHandler(staff: boolean) {
  const db = {
    rpc(_name: string, args: { _role: string }) {
      return Promise.resolve({
        data: staff && args._role === "admin",
        error: null,
      });
    },
    from() {
      return {
        select() {
          return {
            eq() {
              return {
                maybeSingle: () =>
                  Promise.resolve({
                    data: {
                      attachments: [
                        "report-photo/user/proof.jpg",
                        "https://example.test/private",
                      ],
                    },
                    error: null,
                  }),
              };
            },
          };
        },
      };
    },
    storage: {
      from() {
        return {
          createSignedUrls: (paths: string[]) =>
            Promise.resolve({
              data: paths.map((path) => ({
                path,
                signedUrl: `https://signed.test/${path}`,
              })),
              error: null,
            }),
        };
      },
    },
  };
  return createReportEvidenceHandler({
    getAuthContext: () => Promise.resolve({ db, user: { id: staffId } }) as never,
  });
}

Deno.test("report-evidence blocks non-staff callers", async () => {
  const response = await createHandler(false)(getRequest());
  assertEqual(response.status, 403);
});

Deno.test(
  "report-evidence returns only private report-photo signed URLs",
  async () => {
    const response = await createHandler(true)(getRequest());
    assertEqual(response.status, 200);
    const body = await response.json();
    assertEqual(body.urls.length, 1);
    assertEqual(body.urls[0].path, "report-photo/user/proof.jpg");
  },
);
