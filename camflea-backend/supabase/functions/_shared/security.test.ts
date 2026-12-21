import { assertEqual, assertThrows, assertThrowsAsync } from "../_testing/assertions.ts";
import {
  extractBearerToken,
  getAuthContext,
  requireAdmin,
  requireStaff,
  requireUser,
  requireUserBeforeMfa,
  validateSupabaseEnv,
} from "./security.ts";

Deno.test("extractBearerToken strictly requires Bearer scheme", () => {
  assertEqual(extractBearerToken("Bearer abc.def.ghi"), "abc.def.ghi");
  assertEqual(extractBearerToken("bearer   tok123  "), "tok123");
  assertEqual(extractBearerToken("Basic dXNlcjpwYXNz"), null);
  assertEqual(extractBearerToken("raw-token"), null);
  assertEqual(extractBearerToken("Bearer   "), null);
  assertEqual(extractBearerToken(null), null);
});

Deno.test("validateSupabaseEnv fails loudly when env vars are missing", () => {
  assertThrows(
    () => validateSupabaseEnv(undefined, "anon"),
    "Supabase environment is not configured.",
  );
  assertThrows(
    () => validateSupabaseEnv("https://example.supabase.co", ""),
    "Supabase environment is not configured.",
  );
  const env = validateSupabaseEnv("https://example.supabase.co", "anon-key");
  assertEqual(env.supabaseUrl, "https://example.supabase.co");
  assertEqual(env.supabaseAnonKey, "anon-key");
});

Deno.test("getAuthContext treats non-Bearer Authorization as anonymous", async () => {
  let getUserCalled = false;
  const req = new Request("https://camflea.test/auth", {
    headers: { Authorization: "Basic dXNlcjpwYXNz" },
  });
  const ctx = await getAuthContext(req, {
    createClient: () =>
      ({
        auth: {
          getUser: () => {
            getUserCalled = true;
            return Promise.resolve({ data: { user: null } });
          },
        },
        rpc: () => Promise.resolve({ data: null, error: null }),
      }) as never,
  });
  assertEqual(ctx.user, null);
  assertEqual(getUserCalled, false);
});

Deno.test("getAuthContext fails closed with 500 when MFA status RPC errors", async () => {
  const req = new Request("https://camflea.test/auth", {
    headers: { Authorization: "Bearer valid-jwt" },
  });
  await assertThrowsAsync(
    () =>
      getAuthContext(req, {
        createClient: () =>
          ({
            auth: {
              getUser: () => Promise.resolve({ data: { user: { id: "u1" } } }),
            },
            rpc: () => Promise.resolve({ data: null, error: { message: "rpc down" } }),
          }) as never,
      }),
    "Unable to verify account security.",
  );
});

Deno.test("requireUser enforces authentication and MFA verification", () => {
  const dummyDb = {} as never;
  assertThrows(
    () => requireUser({ db: dummyDb, user: null, mfaRequired: false, mfaVerified: false }),
    "Sign in to continue.",
  );
  assertThrows(
    () =>
      requireUser({
        db: dummyDb,
        user: { id: "u1" } as never,
        mfaRequired: true,
        mfaVerified: false,
      }),
    "Complete email verification to continue.",
  );
  const user = requireUserBeforeMfa({
    db: dummyDb,
    user: { id: "u1" } as never,
    mfaRequired: true,
    mfaVerified: false,
  });
  assertEqual(user.id, "u1");
});

Deno.test("requireStaff fails closed with 500 when role RPC fails without positive match", async () => {
  const dbError = {
    rpc: () => Promise.resolve({ data: null, error: { message: "db unavailable" } }),
  };
  const err = await assertThrowsAsync(
    () =>
      requireStaff({
        db: dbError as never,
        user: { id: "u1" } as never,
        mfaRequired: false,
        mfaVerified: false,
      }),
    "Unable to verify staff access.",
  );
  assertEqual((err as { status?: number }).status, 500);
});

Deno.test("requireStaff allows moderator when admin check succeeds false and denies plain student", async () => {
  const modDb = {
    rpc: (_name: string, args: { _role: string }) =>
      Promise.resolve({ data: args._role === "moderator", error: null }),
  };
  const user = await requireStaff({
    db: modDb as never,
    user: { id: "mod-1" } as never,
    mfaRequired: false,
    mfaVerified: false,
  });
  assertEqual(user.id, "mod-1");

  const studentDb = {
    rpc: () => Promise.resolve({ data: false, error: null }),
  };
  const denied = await assertThrowsAsync(
    () =>
      requireStaff({
        db: studentDb as never,
        user: { id: "stu-1" } as never,
        mfaRequired: false,
        mfaVerified: false,
      }),
    "Staff access only.",
  );
  assertEqual((denied as { status?: number }).status, 403);
});

Deno.test("requireAdmin fails closed with 500 on RPC error and 403 for moderator", async () => {
  const errDb = { rpc: () => Promise.resolve({ data: null, error: { message: "boom" } }) };
  const err = await assertThrowsAsync(
    () =>
      requireAdmin({
        db: errDb as never,
        user: { id: "u1" } as never,
        mfaRequired: false,
        mfaVerified: false,
      }),
    "Unable to verify staff access.",
  );
  assertEqual((err as { status?: number }).status, 500);

  const modDb = {
    rpc: (_name: string, args: { _role: string }) =>
      Promise.resolve({ data: args._role === "moderator", error: null }),
  };
  const denied = await assertThrowsAsync(
    () =>
      requireAdmin({
        db: modDb as never,
        user: { id: "mod-1" } as never,
        mfaRequired: false,
        mfaVerified: false,
      }),
    "Administrator access required.",
  );
  assertEqual((denied as { status?: number }).status, 403);
});
