import type { ApiEndpointSpec } from "../api-docs-types";

export const authEndpoints: ApiEndpointSpec[] = [
  // ---- Auth & Security ----------------------------------------------------
  {
    id: "auth-session-get",
    functionName: "auth-session",
    path: "/functions/v1/auth-session",
    method: "GET",
    tag: "Auth & Security",
    summary: "Get current session snapshot, roles, and account status",
    description:
      "Returns the signed-in student profile snippet, unread notification count, staff/admin role flags, and current account moderation status. Returns `{ user: null }` when anonymous or `{ user: null, mfaRequired: true }` before email MFA verification completes.",
    auth: "optional",
    mfaNote: "Returns `{ user: null, mfaRequired: true }` if email MFA is enabled and unverified.",
    clientMethod: "camfleaApi.session() / camfleaApi.roleRedirect()",
    sourceFile: "camflea-backend/supabase/functions/auth-session/handler.ts",
    rpcsAndTables: [
      "student_profiles",
      "marketplace_notifications",
      "rpc:has_role",
      "rpc:marketplace_get_my_account_status",
    ],
    kind: "edge-function",
    responses: [
      {
        status: 200,
        description: "Session snapshot (authenticated or anonymous)",
        example: {
          user: {
            id: "11111111-1111-4111-8111-111111111111",
            firstName: "Ari",
            profileImage: null,
            program: "BSIT",
          },
          unreadCount: 2,
          isAdmin: false,
          isStaff: false,
          roleCheckFailed: false,
          account: {
            status: "active",
            reason: null,
            restriction_expires_at: null,
            warning_count: 0,
          },
        },
      },
      { status: 405, description: "Method not allowed", example: { error: "Method not allowed." } },
    ],
  },
  {
    id: "mfa-email-settings-get",
    functionName: "mfa-email-settings",
    path: "/functions/v1/mfa-email-settings",
    method: "GET",
    tag: "Auth & Security",
    summary: "Read email MFA settings for the signed-in user",
    description:
      "Checks whether email MFA is enabled and whether the caller's `x-camflea-mfa-token` header is currently verified.",
    auth: "authenticated",
    mfaNote: "Allowed before MFA verification (`requireUserBeforeMfa`).",
    clientMethod: "authClient.emailMfaSettings()",
    sourceFile: "camflea-backend/supabase/functions/mfa-email-settings/handler.ts",
    rpcsAndTables: ["rpc:marketplace_email_mfa_status"],
    kind: "edge-function",
    responses: [
      {
        status: 200,
        description: "Current email MFA status",
        example: { enabled: true, verified: false, email: "student@example.edu" },
      },
      { status: 401, description: "Not signed in", example: { error: "Sign in to continue." } },
    ],
  },
  {
    id: "mfa-email-settings-post",
    functionName: "mfa-email-settings",
    path: "/functions/v1/mfa-email-settings",
    method: "POST",
    tag: "Auth & Security",
    summary: "Enable or disable email MFA",
    description:
      "Toggles email MFA for the authenticated user. Disabling MFA requires an already-verified MFA session.",
    auth: "authenticated",
    mfaNote: "Enabling allowed pre-MFA; disabling requires completed MFA verification.",
    clientMethod: "authClient.enableEmailMfa(enabled)",
    sourceFile: "camflea-backend/supabase/functions/mfa-email-settings/handler.ts",
    rpcsAndTables: ["rpc:marketplace_set_email_mfa_enabled"],
    kind: "edge-function",
    contentType: "application/json",
    requestBody: {
      required: true,
      description: "Boolean toggle for email MFA.",
      contentType: "application/json",
      fields: [
        {
          name: "enabled",
          type: "boolean",
          required: true,
          description: "Set `true` to enable email MFA or `false` to disable it.",
        },
      ],
      example: { enabled: true },
    },
    responses: [
      {
        status: 200,
        description: "Updated MFA state",
        example: { enabled: true, verified: false, email: "student@example.edu" },
      },
      { status: 401, description: "Not signed in", example: { error: "Sign in to continue." } },
      {
        status: 403,
        description: "MFA verification required before disabling",
        example: { error: "Complete email verification to continue." },
      },
    ],
  },
  {
    id: "mfa-email-challenge-post",
    functionName: "mfa-email-challenge",
    path: "/functions/v1/mfa-email-challenge",
    method: "POST",
    tag: "Auth & Security",
    summary: "Send a 6-digit email MFA challenge code",
    description:
      "Generates a cryptographically random 6-digit OTP, stores the challenge in Postgres, and emails the code to the user's account email.",
    auth: "authenticated",
    mfaNote: "Allowed before MFA verification (`requireUserBeforeMfa`).",
    clientMethod: "authClient.sendEmailMfaCode()",
    sourceFile: "camflea-backend/supabase/functions/mfa-email-challenge/handler.ts",
    rpcsAndTables: ["rpc:marketplace_create_email_mfa_challenge"],
    kind: "edge-function",
    contentType: "application/json",
    requestBody: {
      required: false,
      description: "Empty JSON object `{}`.",
      contentType: "application/json",
      fields: [],
      example: {},
    },
    responses: [
      {
        status: 200,
        description: "Challenge issued and email dispatched",
        example: {
          challengeId: "99999999-9999-4999-8999-999999999999",
          expiresAt: "2026-12-16T01:30:00Z",
        },
      },
      { status: 401, description: "Not signed in", example: { error: "Sign in to continue." } },
    ],
  },
  {
    id: "mfa-email-verify-post",
    functionName: "mfa-email-verify",
    path: "/functions/v1/mfa-email-verify",
    method: "POST",
    tag: "Auth & Security",
    summary: "Verify a 6-digit email MFA challenge code",
    description:
      "Validates the challenge ID and 6-digit numeric code, returning a verification token to send via `x-camflea-mfa-token`.",
    auth: "authenticated",
    mfaNote: "Allowed before MFA verification (`requireUserBeforeMfa`).",
    clientMethod: "authClient.verifyEmailMfaCode(challengeId, code)",
    sourceFile: "camflea-backend/supabase/functions/mfa-email-verify/handler.ts",
    rpcsAndTables: ["rpc:marketplace_verify_email_mfa_challenge"],
    kind: "edge-function",
    contentType: "application/json",
    requestBody: {
      required: true,
      description: "Challenge ID and 6-digit verification code.",
      contentType: "application/json",
      fields: [
        {
          name: "challengeId",
          type: "string",
          required: true,
          description: "UUID returned by `mfa-email-challenge`.",
          constraints: "max 80 chars",
        },
        {
          name: "code",
          type: "string",
          required: true,
          description: "Six-digit code sent to the user's inbox.",
          constraints: "^\\d{6}$",
        },
      ],
      example: {
        challengeId: "99999999-9999-4999-8999-999999999999",
        code: "123456",
      },
    },
    responses: [
      {
        status: 200,
        description: "Challenge verified",
        example: {
          verificationToken: "mfa_tok_example",
          expiresAt: "2026-12-16T13:20:00Z",
        },
      },
      {
        status: 400,
        description: "Invalid or rejected verification code",
        example: { error: "That code was not accepted. Request a new code and try again." },
      },
    ],
  },
];
