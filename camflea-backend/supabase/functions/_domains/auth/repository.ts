import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { hasRole, unwrap } from "../../_shared/security.ts";

export type SessionProfileRow = {
  first_name?: string | null;
  profile_image?: string | null;
  program?: string | null;
};

export type MfaChallengeRow = {
  challenge_id: string;
  expires_at: string;
};

export type MfaVerificationRow = {
  verified: boolean;
  verification_token: string | null;
  expires_at: string | null;
};

export async function fetchSessionSignals(db: SupabaseClient, userId: string) {
  const [profile, unread, admin, moderator, account] = await Promise.all([
    db
      .from("student_profiles")
      .select("first_name,profile_image,program")
      .eq("user_id", userId)
      .maybeSingle(),
    db
      .from("marketplace_notifications")
      .select("id", { count: "exact", head: true })
      .eq("is_read", false),
    hasRole(db, userId, "admin"),
    hasRole(db, userId, "moderator"),
    db.rpc("marketplace_get_my_account_status"),
  ]);
  return {
    profile: profile.data as SessionProfileRow | null,
    unreadCount: unread.count ?? 0,
    admin,
    moderator,
    account: Array.isArray(account.data) ? (account.data[0] ?? null) : null,
  };
}

export async function createMfaChallengeRecord(
  db: SupabaseClient,
  code: string,
): Promise<MfaChallengeRow | null> {
  const result = unwrap(
    await db.rpc("marketplace_create_email_mfa_challenge", { _code: code }),
  ) as MfaChallengeRow[];
  return result[0] ?? null;
}

export async function setMfaEnabledRecord(
  db: SupabaseClient,
  enabled: boolean,
): Promise<boolean> {
  const result = unwrap(
    await db.rpc("marketplace_set_email_mfa_enabled", { _enabled: enabled }),
  );
  return result === true;
}

export async function verifyMfaChallengeRecord(
  db: SupabaseClient,
  challengeId: string,
  code: string,
): Promise<MfaVerificationRow | null> {
  const result = unwrap(
    await db.rpc("marketplace_verify_email_mfa_challenge", {
      _challenge_id: challengeId,
      _code: code,
    }),
  ) as MfaVerificationRow[];
  return result[0] ?? null;
}
