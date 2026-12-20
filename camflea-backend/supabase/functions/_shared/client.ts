import {
  createClient,
  type SupabaseClient,
  type User,
} from "npm:@supabase/supabase-js@2";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}

export type AuthContext = {
  db: SupabaseClient;
  user: User | null;
  mfaRequired: boolean;
  mfaVerified: boolean;
};

/**
 * Creates a request-scoped Supabase client that forwards the caller's Authorization
 * header so Postgres Row Level Security and RPC checks remain authoritative.
 */
export function createRequestClient(req: Request): SupabaseClient {
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const authorization = req.headers.get("Authorization") ?? "";

  return createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function getAuthContext(req: Request): Promise<AuthContext> {
  const db = createRequestClient(req);
  const authorization = req.headers.get("Authorization") ?? "";
  const token = authorization.replace(/^Bearer\s+/i, "");
  if (!token) return { db, user: null, mfaRequired: false, mfaVerified: false };

  const mfaToken = req.headers.get("x-camflea-mfa-token");
  // Token validation and MFA status are independent round trips: run them together.
  const [{ data }, { data: mfaState, error: mfaError }] = await Promise.all([
    db.auth.getUser(token),
    db.rpc("marketplace_email_mfa_status", { _token: mfaToken }),
  ]);
  const user = data.user ?? null;
  if (!user) return { db, user: null, mfaRequired: false, mfaVerified: false };
  if (mfaError) {
    throw new ApiError("Unable to verify account security.", 500);
  }
  const state = Array.isArray(mfaState) ? mfaState[0] : mfaState;
  return {
    db,
    user,
    mfaRequired: state?.enabled === true,
    mfaVerified: state?.verified === true,
  };
}

export function requireUser(ctx: AuthContext): User {
  if (!ctx.user) throw new ApiError("Sign in to continue.", 401);
  if (ctx.mfaRequired && !ctx.mfaVerified) {
    throw new ApiError("Complete email verification to continue.", 403);
  }
  return ctx.user;
}

export function requireUserBeforeMfa(ctx: AuthContext): User {
  if (!ctx.user) throw new ApiError("Sign in to continue.", 401);
  return ctx.user;
}

export function unwrap<T>(result: {
  data: T;
  error: { message: string } | null;
}): T {
  if (result.error) throw new ApiError(result.error.message);
  return result.data;
}

export async function hasRole(
  db: SupabaseClient,
  userId: string,
  role: "admin" | "moderator",
) {
  const { data, error } = await db.rpc("has_role", {
    _user_id: userId,
    _role: role,
  });
  return { value: data === true, failed: Boolean(error) };
}

export async function requireStaff(ctx: AuthContext): Promise<User> {
  const user = requireUser(ctx);
  const [admin, moderator] = await Promise.all([
    hasRole(ctx.db, user.id, "admin"),
    hasRole(ctx.db, user.id, "moderator"),
  ]);
  if (!admin.value && !moderator.value) {
    throw new ApiError("Staff access only.", 403);
  }
  return user;
}

export async function requireAdmin(ctx: AuthContext): Promise<User> {
  const user = requireUser(ctx);
  const admin = await hasRole(ctx.db, user.id, "admin");
  if (admin.failed) throw new ApiError("Unable to verify staff access.", 500);
  if (!admin.value) throw new ApiError("Administrator access required.", 403);
  return user;
}
