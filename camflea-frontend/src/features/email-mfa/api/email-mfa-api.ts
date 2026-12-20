import { invokeFunction, setCamfleaMfaToken } from "@/shared/api/transport";

export type EmailMfaSettings = {
  enabled: boolean;
  verified: boolean;
  email: string | null;
};

export const emailMfaApi = {
  settings: () => invokeFunction<EmailMfaSettings>("mfa-email-settings"),
  setEnabled: (enabled: boolean) =>
    invokeFunction<EmailMfaSettings>("mfa-email-settings", {
      method: "POST",
      body: { enabled },
    }),
  sendCode: () =>
    invokeFunction<{ challengeId: string; expiresAt: string }>("mfa-email-challenge", {
      method: "POST",
      body: {},
    }),
  verifyCode: async (challengeId: string, code: string) => {
    const result = await invokeFunction<{ verificationToken: string; expiresAt: string }>(
      "mfa-email-verify",
      { method: "POST", body: { challengeId, code } },
    );
    setCamfleaMfaToken(result.verificationToken);
    return result;
  },
};
