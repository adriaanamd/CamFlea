import { type AuthContext, getAuthContext } from "../_shared/security.ts";
import { createEndpoint } from "../_shared/http.ts";
import { parseJsonBody } from "../_shared/validation.ts";
import { verifyEmailMfaChallenge } from "../_domains/auth/service.ts";

export type MfaEmailVerifyDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
};

const defaultDeps: MfaEmailVerifyDeps = { getAuthContext };

export function createMfaEmailVerifyHandler(
  deps: MfaEmailVerifyDeps = defaultDeps,
) {
  return createEndpoint(["POST"], "mfa-email-verify", async (req) => {
    const ctx = await deps.getAuthContext(req);
    const body = await parseJsonBody(req);
    return await verifyEmailMfaChallenge(ctx, body);
  });
}
