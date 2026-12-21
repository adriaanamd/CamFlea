import { type AuthContext, getAuthContext } from "../_shared/security.ts";
import { createEndpoint } from "../_shared/http.ts";
import { sendMfaEmail } from "../_shared/mfa-email.ts";
import { createEmailMfaChallenge } from "../_domains/auth/service.ts";

export type MfaEmailChallengeDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
  sendEmail(to: string, code: string): Promise<void>;
  createCode?(): string;
};

const defaultDeps: MfaEmailChallengeDeps = {
  getAuthContext,
  sendEmail: sendMfaEmail,
};

export function createMfaEmailChallengeHandler(
  deps: MfaEmailChallengeDeps = defaultDeps,
) {
  return createEndpoint(["POST"], "mfa-email-challenge", async (req) => {
    const ctx = await deps.getAuthContext(req);
    return await createEmailMfaChallenge(ctx, {
      sendEmail: deps.sendEmail,
      createCode: deps.createCode,
    });
  });
}
