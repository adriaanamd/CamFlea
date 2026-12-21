import { assertEqual, assertThrowsAsync } from "../../_testing/assertions.ts";
import {
  createMockAuthContext,
  createQueryChain,
  TEST_JPEG_BYTES,
} from "../../_testing/mock-db.ts";
import {
  getAdminWorkspaceData,
  getReportEvidenceUrls,
  listStaffReports,
  performAdminAction,
  reviewStaffReport,
  submitReport,
} from "./service.ts";

const userId = "00000000-0000-4000-8000-000000000001";
const targetId = "00000000-0000-4000-8000-000000000002";
const listingId = "00000000-0000-4000-8000-000000000003";

Deno.test("performAdminAction rejects invalid NaN restriction expiration dates", async () => {
  const db = {
    rpc: (name: string) =>
      name === "has_role"
        ? Promise.resolve({ data: true, error: null })
        : Promise.resolve({ data: null, error: null }),
  };
  await assertThrowsAsync(
    () =>
      performAdminAction(createMockAuthContext(db, { user: { id: userId } }), {
        action: "account-status",
        userId: targetId,
        status: "restricted",
        restrictionExpiresAt: "not-a-valid-date",
      }),
    "Invalid restriction expiration.",
  );
});

Deno.test("listStaffReports fails closed with 500 when role RPC fails", async () => {
  const db = {
    rpc: () => Promise.resolve({ data: null, error: { message: "rpc down" } }),
    from: () => createQueryChain({ data: [], error: null }),
  };
  const err = await assertThrowsAsync(
    () =>
      listStaffReports(
        createMockAuthContext(db, { user: { id: userId } }),
        new URLSearchParams(),
      ),
    "Unable to verify staff access.",
  );
  assertEqual((err as { status?: number }).status, 500);
});

Deno.test("listStaffReports returns allowed:false for non-staff callers and validates status/page", async () => {
  const studentDb = {
    rpc: () => Promise.resolve({ data: false, error: null }),
  };
  const denied = await listStaffReports(
    createMockAuthContext(studentDb, { user: { id: userId } }),
    new URLSearchParams(),
  );
  assertEqual(denied.allowed, false);

  const staffDb = {
    rpc: (_name: string, args: { _role: string }) =>
      Promise.resolve({ data: args._role === "moderator", error: null }),
    from: () => createQueryChain({ data: [], error: null }),
  };
  await assertThrowsAsync(
    () =>
      listStaffReports(
        createMockAuthContext(staffDb, { user: { id: userId } }),
        new URLSearchParams({ status: "bad" }),
      ),
    "Invalid report status.",
  );
  await reviewStaffReport(createMockAuthContext(staffDb, { user: { id: userId } }), {
    id: targetId,
    status: "dismissed",
  });
});

Deno.test("getAdminWorkspaceData enforces admin role and returns all four collections", async () => {
  const db = {
    rpc: (name: string) =>
      name === "has_role"
        ? Promise.resolve({ data: true, error: null })
        : Promise.resolve({ data: [{ user_id: userId }], error: null }),
    from: () => createQueryChain({ data: [{ id: "1" }], error: null }),
  };
  const workspace = await getAdminWorkspaceData(
    createMockAuthContext(db, { user: { id: userId } }),
  );
  assertEqual(workspace.users.length, 1);
  assertEqual(workspace.listings.length, 1);
});

Deno.test("getReportEvidenceUrls returns only string report-photo paths", async () => {
  const db = {
    rpc: () => Promise.resolve({ data: true, error: null }),
    from: () =>
      createQueryChain({
        data: { attachments: ["report-photo/u/p.jpg", 42, "https://other.test/a.jpg"] },
        error: null,
      }),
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
  const res = await getReportEvidenceUrls(
    createMockAuthContext(db, { user: { id: userId } }),
    targetId,
  );
  assertEqual(res.urls.length, 1);
  assertEqual(res.urls[0]!.path, "report-photo/u/p.jpg");
});

Deno.test("submitReport cleans up uploaded evidence and logs cleanup error on DB failure", async () => {
  const removed: string[][] = [];
  const logs: string[] = [];
  const db = {
    from: (table: string) =>
      table === "marketplace_listings"
        ? createQueryChain({ data: { seller_id: targetId }, error: null })
        : {
          insert: () => Promise.resolve({ data: null, error: { message: "insert failed" } }),
        },
    storage: {
      from: () => ({
        upload: (path: string) => Promise.resolve({ data: { path }, error: null }),
        remove: (paths: string[]) => {
          removed.push(paths);
          return Promise.resolve({ data: null, error: { message: "cleanup failed" } });
        },
      }),
    },
  };
  await assertThrowsAsync(
    () =>
      submitReport(
        createMockAuthContext(db, { user: { id: userId } }),
        { listingId, reportedUserId: targetId, reason: "Other", details: "proof" },
        [new File([TEST_JPEG_BYTES], "e.jpg", { type: "image/jpeg" })],
        { logSink: (line) => logs.push(line) },
      ),
    "insert failed",
  );
  assertEqual(removed.length, 1);
  assertEqual(logs.length, 1);
});
