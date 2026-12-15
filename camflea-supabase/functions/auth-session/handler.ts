import {
  type AuthContext,
  getAuthContext,
  hasRole,
} from "../_shared/client.ts";
import { createEndpoint } from "../_shared/endpoint.ts";

export type AuthSessionDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
};

const defaultDeps: AuthSessionDeps = { getAuthContext };

export function createAuthSessionHandler(deps: AuthSessionDeps = defaultDeps) {
  return createEndpoint(["GET"], "auth-session", async (req) => {
    const ctx = await deps.getAuthContext(req);
    const user = ctx.user;
    if (!user) return { user: null };
    if (ctx.mfaRequired && !ctx.mfaVerified) {
      return { user: null, mfaRequired: true };
    }

    const [profile, unread, admin, moderator, account] = await Promise.all([
      ctx.db
        .from("student_profiles")
        .select("first_name,profile_image,program")
        .eq("user_id", user.id)
        .maybeSingle(),
      ctx.db
        .from("marketplace_notifications")
        .select("id", { count: "exact", head: true })
        .eq("is_read", false),
      hasRole(ctx.db, user.id, "admin"),
      hasRole(ctx.db, user.id, "moderator"),
      ctx.db.rpc("marketplace_get_my_account_status"),
    ]);

    const meta = user.user_metadata as { first_name?: string } | undefined;
    return {
      user: {
        id: user.id,
        firstName: profile.data?.first_name || meta?.first_name || "Student",
        profileImage: profile.data?.profile_image ?? null,
        program: profile.data?.program ?? null,
      },
      unreadCount: unread.count ?? 0,
      isAdmin: admin.value,
      isStaff: admin.value || moderator.value,
      roleCheckFailed: admin.failed || moderator.failed,
      account: account.data?.[0] ?? null,
    };
  });
}
