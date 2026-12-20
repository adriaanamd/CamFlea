import {
  type AuthContext,
  getAuthContext,
  requireUserBeforeMfa,
  unwrap,
} from "../_shared/client.ts";
import { ApiError } from "../_shared/client.ts";
import { createEndpoint } from "../_shared/endpoint.ts";
import { parseJsonBody, str } from "../_shared/validation.ts";

export type MfaEmailVerifyDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
};

const defaultDeps: MfaEmailVerifyDeps = { getAuthContext };

export function createMfaEmailVerifyHandler(
  deps: MfaEmailVerifyDeps = defaultDeps,
) {
  return createEndpoint(["POST"], "mfa-email-verify", async (req) => {
    const ctx = await deps.getAuthContext(req);
    requireUserBeforeMfa(ctx);
    const body = await parseJsonBody(req);
    const challengeId = str(body, "challengeId", 80);
    const code = str(body, "code", 6);
    if (!/^\d{6}$/.test(code))
      throw new ApiError("Enter the six-digit code from your email.");

    const result = unwrap(
      await ctx.db.rpc("marketplace_verify_email_mfa_challenge", {
        _challenge_id: challengeId,
        _code: code,
      }),
    ) as {
      verified: boolean;
      verification_token: string | null;
      expires_at: string | null;
    }[];
    const verification = result[0];
    if (!verification?.verified || !verification.verification_token) {
      throw new ApiError(
        "That code was not accepted. Request a new code and try again.",
      );
    }
    return {
      verificationToken: verification.verification_token,
      expiresAt: verification.expires_at,
    };
  });
}
