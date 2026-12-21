import { assertEqual, assertThrowsAsync } from "../../_testing/assertions.ts";
import { createMockAuthContext, createQueryChain } from "../../_testing/mock-db.ts";
import {
  createEmailMfaChallenge,
  getAuthSessionSnapshot,
  getEmailMfaSettings,
  setEmailMfaEnabled,
  verifyEmailMfaChallenge,
} from "./service.ts";

Deno.test("getAuthSessionSnapshot returns anonymous and mfaRequired shapes without querying DB", async () => {
  const db = {
    from: () => {
      throw new Error("Should not query DB");
    },
    rpc: () => {
      throw new Error("Should not call RPC");
    },
  };
  assertEqual((await getAuthSessionSnapshot(createMockAuthContext(db, { user: null }))).user, null);
  const mfaPending = await getAuthSessionSnapshot(
    createMockAuthContext(db, { user: { id: "u1" }, mfaRequired: true, mfaVerified: false }),
  );
  assertEqual(mfaPending.user, null);
  assertEqual("mfaRequired" in mfaPending && mfaPending.mfaRequired, true);
});

Deno.test("getAuthSessionSnapshot reports roleCheckFailed when role RPC errors", async () => {
  const db = {
    from: (table: string) =>
      table === "student_profiles"
        ? createQueryChain({
          data: { first_name: "Ana", profile_image: null, program: "BSCS" },
          error: null,
        })
        : createQueryChain({ data: null, error: null, count: 3 }),
    rpc: (name: string) =>
      name === "has_role"
        ? Promise.resolve({ data: null, error: { message: "role error" } })
        : Promise.resolve({ data: [{ status: "active" }], error: null }),
  };
  const snapshot = await getAuthSessionSnapshot(
    createMockAuthContext(db, { user: { id: "u1" } }),
  );
  assertEqual(snapshot.user?.firstName, "Ana");
  assertEqual("unreadCount" in snapshot ? snapshot.unreadCount : -1, 3);
  assertEqual("roleCheckFailed" in snapshot ? snapshot.roleCheckFailed : false, true);
  assertEqual("isAdmin" in snapshot ? snapshot.isAdmin : true, false);
});

Deno.test("createEmailMfaChallenge creates challenge and sends generated code", async () => {
  let sentTo = "";
  let sentCode = "";
  const db = {
    rpc: (_name: string, args: { _code: string }) => {
      assertEqual(args._code, "123456");
      return Promise.resolve({
        data: [{ challenge_id: "ch-1", expires_at: "2026-12-21T12:00:00Z" }],
        error: null,
      });
    },
  };
  const result = await createEmailMfaChallenge(
    createMockAuthContext(db, { user: { id: "u1", email: "ana@school.edu" } }),
    {
      createCode: () => "123456",
      sendEmail: (to, code) => {
        sentTo = to;
        sentCode = code;
        return Promise.resolve();
      },
    },
  );
  assertEqual(result.challengeId, "ch-1");
  assertEqual(sentTo, "ana@school.edu");
  assertEqual(sentCode, "123456");
});

Deno.test("setEmailMfaEnabled requires verified MFA before disabling", async () => {
  const db = {
    rpc: () => Promise.resolve({ data: false, error: null }),
  };
  assertEqual(
    getEmailMfaSettings(
      createMockAuthContext(db, {
        user: { id: "u1", email: "ana@school.edu" },
        mfaRequired: true,
        mfaVerified: false,
      }),
    ).enabled,
    true,
  );
  await assertThrowsAsync(
    () =>
      setEmailMfaEnabled(
        createMockAuthContext(db, {
          user: { id: "u1", email: "ana@school.edu" },
          mfaRequired: true,
          mfaVerified: false,
        }),
        { enabled: false },
      ),
    "Complete email verification to continue.",
  );
});

Deno.test("verifyEmailMfaChallenge validates 6-digit code and returns token", async () => {
  const db = {
    rpc: () =>
      Promise.resolve({
        data: [{
          verified: true,
          verification_token: "tok-abc",
          expires_at: "2026-12-21T12:10:00Z",
        }],
        error: null,
      }),
  };
  await assertThrowsAsync(
    () =>
      verifyEmailMfaChallenge(createMockAuthContext(db), {
        challengeId: "ch-1",
        code: "12ab56",
      }),
    "Enter the six-digit code from your email.",
  );
  const res = await verifyEmailMfaChallenge(createMockAuthContext(db), {
    challengeId: "ch-1",
    code: "654321",
  });
  assertEqual(res.verificationToken, "tok-abc");
});
