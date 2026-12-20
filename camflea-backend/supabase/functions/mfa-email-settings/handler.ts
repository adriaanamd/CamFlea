import {
  type AuthContext,
  getAuthContext,
  requireUser,
  requireUserBeforeMfa,
  unwrap,
} from "../_shared/client.ts";
import { createEndpoint } from "../_shared/endpoint.ts";
import { parseJsonBody } from "../_shared/validation.ts";

export type MfaEmailSettingsDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
};

const defaultDeps: MfaEmailSettingsDeps = { getAuthContext };

export function createMfaEmailSettingsHandler(
  deps: MfaEmailSettingsDeps = defaultDeps,
) {
  return createEndpoint(["GET", "POST"], "mfa-email-settings", async (req) => {
    const ctx = await deps.getAuthContext(req);
    const user = requireUserBeforeMfa(ctx);

    if (req.method === "GET") {
      return {
        enabled: ctx.mfaRequired,
        verified: ctx.mfaVerified,
        email: user.email,
      };
    }

    const body = await parseJsonBody(req);
    if (typeof body.enabled !== "boolean")
      throw new Error("Invalid enabled setting.");
    if (!body.enabled) requireUser(ctx);
    const enabled = unwrap(
      await ctx.db.rpc("marketplace_set_email_mfa_enabled", {
        _enabled: body.enabled,
      }),
    );
    return { enabled: enabled === true, verified: false, email: user.email };
  });
}
