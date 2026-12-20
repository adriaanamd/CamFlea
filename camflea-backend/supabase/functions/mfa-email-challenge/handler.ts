import {
  type AuthContext,
  getAuthContext,
  requireUserBeforeMfa,
  unwrap,
} from "../_shared/client.ts";
import { createEndpoint } from "../_shared/endpoint.ts";
import { sendMfaEmail } from "../_shared/mfa-email.ts";

export type MfaEmailChallengeDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
  sendEmail(to: string, code: string): Promise<void>;
  createCode?(): string;
};

function createCode() {
  const bytes = new Uint32Array(1);
  crypto.getRandomValues(bytes);
  return String(bytes[0]! % 1_000_000).padStart(6, "0");
}

const defaultDeps: MfaEmailChallengeDeps = {
  getAuthContext,
  sendEmail: sendMfaEmail,
};

export function createMfaEmailChallengeHandler(
  deps: MfaEmailChallengeDeps = defaultDeps,
) {
  return createEndpoint(["POST"], "mfa-email-challenge", async (req) => {
    const ctx = await deps.getAuthContext(req);
    const user = requireUserBeforeMfa(ctx);
    if (!user.email) throw new Error("The account has no email address.");

    const code = (deps.createCode ?? createCode)();
    const result = unwrap(
      await ctx.db.rpc("marketplace_create_email_mfa_challenge", {
        _code: code,
      }),
    ) as { challenge_id: string; expires_at: string }[];
    const challenge = result[0];
    if (!challenge)
      throw new Error("Could not create an email verification challenge.");

    await deps.sendEmail(user.email, code);
    return {
      challengeId: challenge.challenge_id,
      expiresAt: challenge.expires_at,
    };
  });
}
