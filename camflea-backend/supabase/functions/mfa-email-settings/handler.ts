import { type AuthContext, getAuthContext } from "../_shared/security.ts";
import { createEndpoint } from "../_shared/http.ts";
import { parseJsonBody } from "../_shared/validation.ts";
import { getEmailMfaSettings, setEmailMfaEnabled } from "../_domains/auth/service.ts";

export type MfaEmailSettingsDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
};

const defaultDeps: MfaEmailSettingsDeps = { getAuthContext };

export function createMfaEmailSettingsHandler(
  deps: MfaEmailSettingsDeps = defaultDeps,
) {
  return createEndpoint(["GET", "POST"], "mfa-email-settings", async (req) => {
    const ctx = await deps.getAuthContext(req);
    if (req.method === "GET") {
      return getEmailMfaSettings(ctx);
    }
    const body = await parseJsonBody(req);
    return await setEmailMfaEnabled(ctx, body);
  });
}
