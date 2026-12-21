import { ApiError } from "../../_shared/http.ts";
import { sendMfaEmail } from "../../_shared/mfa-email.ts";
import {
  type AuthContext,
  requireUser,
  requireUserBeforeMfa,
} from "../../_shared/security.ts";
import { type Body, str } from "../../_shared/validation.ts";
import {
  createMfaChallengeRecord,
  fetchSessionSignals,
  setMfaEnabledRecord,
  verifyMfaChallengeRecord,
} from "./repository.ts";

export function generateSixDigitCode(): string {
  const bytes = new Uint32Array(1);
  crypto.getRandomValues(bytes);
  return String(bytes[0]! % 1_000_000).padStart(6, "0");
}

export async function getAuthSessionSnapshot(ctx: AuthContext) {
  const user = ctx.user;
  if (!user) return { user: null };
  if (ctx.mfaRequired && !ctx.mfaVerified) {
    return { user: null, mfaRequired: true };
  }

  const signals = await fetchSessionSignals(ctx.db, user.id);
  const meta = user.user_metadata as { first_name?: string } | undefined;
  return {
    user: {
      id: user.id,
      firstName: signals.profile?.first_name || meta?.first_name || "Student",
      profileImage: signals.profile?.profile_image ?? null,
      program: signals.profile?.program ?? null,
    },
    unreadCount: signals.unreadCount,
    isAdmin: signals.admin.value,
    isStaff: signals.admin.value || signals.moderator.value,
    roleCheckFailed: signals.admin.failed || signals.moderator.failed,
    account: signals.account,
  };
}

export type MfaChallengeOptions = {
  sendEmail?: (to: string, code: string) => Promise<void>;
  createCode?: () => string;
};

export async function createEmailMfaChallenge(
  ctx: AuthContext,
  options: MfaChallengeOptions = {},
) {
  const user = requireUserBeforeMfa(ctx);
  if (!user.email) throw new Error("The account has no email address.");

  const code = (options.createCode ?? generateSixDigitCode)();
  const challenge = await createMfaChallengeRecord(ctx.db, code);
  if (!challenge) {
    throw new Error("Could not create an email verification challenge.");
  }

  await (options.sendEmail ?? sendMfaEmail)(user.email, code);
  return {
    challengeId: challenge.challenge_id,
    expiresAt: challenge.expires_at,
  };
}

export function getEmailMfaSettings(ctx: AuthContext) {
  const user = requireUserBeforeMfa(ctx);
  return {
    enabled: ctx.mfaRequired,
    verified: ctx.mfaVerified,
    email: user.email,
  };
}

export async function setEmailMfaEnabled(ctx: AuthContext, body: Body) {
  const user = requireUserBeforeMfa(ctx);
  if (typeof body.enabled !== "boolean") {
    throw new Error("Invalid enabled setting.");
  }
  if (!body.enabled) requireUser(ctx);
  const enabled = await setMfaEnabledRecord(ctx.db, body.enabled);
  return { enabled, verified: false, email: user.email };
}

export async function verifyEmailMfaChallenge(ctx: AuthContext, body: Body) {
  requireUserBeforeMfa(ctx);
  const challengeId = str(body, "challengeId", 80);
  const code = str(body, "code", 6);
  if (!/^\d{6}$/.test(code)) {
    throw new ApiError("Enter the six-digit code from your email.");
  }

  const verification = await verifyMfaChallengeRecord(ctx.db, challengeId, code);
  if (!verification?.verified || !verification.verification_token) {
    throw new ApiError(
      "That code was not accepted. Request a new code and try again.",
    );
  }
  return {
    verificationToken: verification.verification_token,
    expiresAt: verification.expires_at,
  };
}
