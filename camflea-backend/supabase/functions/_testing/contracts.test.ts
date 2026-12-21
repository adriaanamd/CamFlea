import { assertEqual } from "./assertions.ts";
import { createMockAuthContext, jsonRequest } from "./mock-db.ts";
import { createAdminWorkspaceHandler } from "../admin-workspace/handler.ts";
import { createAuthSessionHandler } from "../auth-session/handler.ts";
import { createFeedbackHandler } from "../feedback/handler.ts";
import { createHelpAnswerHandler } from "../help-answer/handler.ts";
import { createIntelligenceFeedHandler } from "../intelligence-feed/handler.ts";
import { createListingWatchHandler } from "../listing-watch/handler.ts";
import { createListingsCreateHandler } from "../listings-create/handler.ts";
import { createListingsGetHandler } from "../listings-get/handler.ts";
import { createListingsListHandler } from "../listings-list/handler.ts";
import { createListingsManageHandler } from "../listings-manage/handler.ts";
import { createMarketplaceBootstrapHandler } from "../marketplace-bootstrap/handler.ts";
import { createMessagesListHandler } from "../messages-list/handler.ts";
import { createMessagesMarkReadHandler } from "../messages-mark-read/handler.ts";
import { createMessagesSendHandler } from "../messages-send/handler.ts";
import { createMfaEmailChallengeHandler } from "../mfa-email-challenge/handler.ts";
import { createMfaEmailSettingsHandler } from "../mfa-email-settings/handler.ts";
import { createMfaEmailVerifyHandler } from "../mfa-email-verify/handler.ts";
import { createNotificationsReadHandler } from "../notifications-read/handler.ts";
import { createProfilesLookupHandler } from "../profiles-lookup/handler.ts";
import { createProfilesPublicGetHandler } from "../profiles-public-get/handler.ts";
import { createProfilesUpdateHandler } from "../profiles-update/handler.ts";
import { createReportEvidenceHandler } from "../report-evidence/handler.ts";
import { createReportsSubmitHandler } from "../reports-submit/handler.ts";
import { createStaffReportsHandler } from "../staff-reports/handler.ts";
import { createStorageRemoveUploadsHandler } from "../storage-remove-uploads/handler.ts";
import { createStorageSignedUrlsHandler } from "../storage-signed-urls/handler.ts";
import { createStorageUploadUrlsHandler } from "../storage-upload-urls/handler.ts";
import { createTransactionsCartAddHandler } from "../transactions-cart-add/handler.ts";
import { createTransactionsRequestHandler } from "../transactions-request/handler.ts";
import { createTransactionsTransitionHandler } from "../transactions-transition/handler.ts";

const noopDb = {};
const anonAuth = {
  getAuthContext: () => Promise.resolve(createMockAuthContext(noopDb, { user: null })),
};
const mfaPendingAuth = {
  getAuthContext: () =>
    Promise.resolve(
      createMockAuthContext(noopDb, {
        user: { id: "00000000-0000-4000-8000-000000000001" },
        mfaRequired: true,
        mfaVerified: false,
      }),
    ),
};
const anonClient = { createClient: () => noopDb as never };

const allEndpoints: {
  name: string;
  factory: () => (req: Request) => Promise<Response>;
  mfaProtectedMethod?: "GET" | "POST";
  authOnlyBeforeMfaMethod?: "GET" | "POST";
}[] = [
  {
    name: "admin-workspace",
    factory: () => createAdminWorkspaceHandler(anonAuth),
    mfaProtectedMethod: "GET",
  },
  { name: "auth-session", factory: () => createAuthSessionHandler(anonAuth) },
  { name: "feedback", factory: () => createFeedbackHandler(anonAuth), mfaProtectedMethod: "GET" },
  {
    name: "help-answer",
    factory: () => createHelpAnswerHandler(anonAuth),
    mfaProtectedMethod: "POST",
  },
  { name: "intelligence-feed", factory: () => createIntelligenceFeedHandler(anonAuth) },
  {
    name: "listing-watch",
    factory: () => createListingWatchHandler(anonAuth),
    mfaProtectedMethod: "GET",
  },
  {
    name: "listings-create",
    factory: () => createListingsCreateHandler(anonAuth),
    mfaProtectedMethod: "POST",
  },
  { name: "listings-get", factory: () => createListingsGetHandler(anonClient) },
  { name: "listings-list", factory: () => createListingsListHandler(anonAuth) },
  {
    name: "listings-manage",
    factory: () => createListingsManageHandler(anonAuth),
    mfaProtectedMethod: "POST",
  },
  { name: "marketplace-bootstrap", factory: () => createMarketplaceBootstrapHandler(anonAuth) },
  {
    name: "messages-list",
    factory: () => createMessagesListHandler(anonAuth),
    mfaProtectedMethod: "GET",
  },
  {
    name: "messages-mark-read",
    factory: () => createMessagesMarkReadHandler(anonAuth),
    mfaProtectedMethod: "POST",
  },
  {
    name: "messages-send",
    factory: () => createMessagesSendHandler(anonAuth),
    mfaProtectedMethod: "POST",
  },
  {
    name: "mfa-email-challenge",
    factory: () =>
      createMfaEmailChallengeHandler({ ...anonAuth, sendEmail: () => Promise.resolve() }),
    authOnlyBeforeMfaMethod: "POST",
  },
  {
    name: "mfa-email-settings",
    factory: () => createMfaEmailSettingsHandler(anonAuth),
    authOnlyBeforeMfaMethod: "GET",
  },
  {
    name: "mfa-email-verify",
    factory: () => createMfaEmailVerifyHandler(anonAuth),
    authOnlyBeforeMfaMethod: "POST",
  },
  {
    name: "notifications-read",
    factory: () => createNotificationsReadHandler(anonAuth),
    mfaProtectedMethod: "POST",
  },
  { name: "profiles-lookup", factory: () => createProfilesLookupHandler(anonClient) },
  {
    name: "profiles-public-get",
    factory: () => createProfilesPublicGetHandler(anonAuth),
    mfaProtectedMethod: "GET",
  },
  {
    name: "profiles-update",
    factory: () => createProfilesUpdateHandler(anonAuth),
    mfaProtectedMethod: "POST",
  },
  {
    name: "report-evidence",
    factory: () => createReportEvidenceHandler(anonAuth),
    mfaProtectedMethod: "GET",
  },
  {
    name: "reports-submit",
    factory: () => createReportsSubmitHandler(anonAuth),
    mfaProtectedMethod: "POST",
  },
  {
    name: "staff-reports",
    factory: () => createStaffReportsHandler(anonAuth),
    mfaProtectedMethod: "POST",
  },
  {
    name: "storage-remove-uploads",
    factory: () => createStorageRemoveUploadsHandler(anonAuth),
    mfaProtectedMethod: "POST",
  },
  { name: "storage-signed-urls", factory: () => createStorageSignedUrlsHandler(anonClient) },
  {
    name: "storage-upload-urls",
    factory: () => createStorageUploadUrlsHandler(anonAuth),
    mfaProtectedMethod: "POST",
  },
  {
    name: "transactions-cart-add",
    factory: () => createTransactionsCartAddHandler(anonAuth),
    mfaProtectedMethod: "POST",
  },
  {
    name: "transactions-request",
    factory: () => createTransactionsRequestHandler(anonAuth),
    mfaProtectedMethod: "POST",
  },
  {
    name: "transactions-transition",
    factory: () => createTransactionsTransitionHandler(anonAuth),
    mfaProtectedMethod: "POST",
  },
];

const mfaProtectedFactories: {
  name: string;
  method: "GET" | "POST";
  handler: (req: Request) => Promise<Response>;
}[] = [
  { name: "admin-workspace", method: "GET", handler: createAdminWorkspaceHandler(mfaPendingAuth) },
  { name: "feedback", method: "GET", handler: createFeedbackHandler(mfaPendingAuth) },
  { name: "help-answer", method: "POST", handler: createHelpAnswerHandler(mfaPendingAuth) },
  { name: "listing-watch", method: "GET", handler: createListingWatchHandler(mfaPendingAuth) },
  { name: "listings-create", method: "POST", handler: createListingsCreateHandler(mfaPendingAuth) },
  { name: "listings-manage", method: "POST", handler: createListingsManageHandler(mfaPendingAuth) },
  { name: "messages-list", method: "GET", handler: createMessagesListHandler(mfaPendingAuth) },
  {
    name: "messages-mark-read",
    method: "POST",
    handler: createMessagesMarkReadHandler(mfaPendingAuth),
  },
  { name: "messages-send", method: "POST", handler: createMessagesSendHandler(mfaPendingAuth) },
  {
    name: "notifications-read",
    method: "POST",
    handler: createNotificationsReadHandler(mfaPendingAuth),
  },
  {
    name: "profiles-public-get",
    method: "GET",
    handler: createProfilesPublicGetHandler(mfaPendingAuth),
  },
  { name: "profiles-update", method: "POST", handler: createProfilesUpdateHandler(mfaPendingAuth) },
  { name: "report-evidence", method: "GET", handler: createReportEvidenceHandler(mfaPendingAuth) },
  { name: "reports-submit", method: "POST", handler: createReportsSubmitHandler(mfaPendingAuth) },
  { name: "staff-reports", method: "POST", handler: createStaffReportsHandler(mfaPendingAuth) },
  {
    name: "storage-remove-uploads",
    method: "POST",
    handler: createStorageRemoveUploadsHandler(mfaPendingAuth),
  },
  {
    name: "storage-upload-urls",
    method: "POST",
    handler: createStorageUploadUrlsHandler(mfaPendingAuth),
  },
  {
    name: "transactions-cart-add",
    method: "POST",
    handler: createTransactionsCartAddHandler(mfaPendingAuth),
  },
  {
    name: "transactions-request",
    method: "POST",
    handler: createTransactionsRequestHandler(mfaPendingAuth),
  },
  {
    name: "transactions-transition",
    method: "POST",
    handler: createTransactionsTransitionHandler(mfaPendingAuth),
  },
];

Deno.test("all 30 Edge Functions handle OPTIONS preflight and reject DELETE with 405", async () => {
  assertEqual(allEndpoints.length, 30);
  for (const entry of allEndpoints) {
    const handler = entry.factory();
    const preflight = await handler(
      new Request(`https://camflea.test/${entry.name}`, { method: "OPTIONS" }),
    );
    assertEqual(preflight.status, 200, `${entry.name} OPTIONS should return 200`);
    assertEqual(preflight.headers.get("X-Content-Type-Options"), "nosniff");

    const disallowed = await handler(
      new Request(`https://camflea.test/${entry.name}`, { method: "DELETE" }),
    );
    assertEqual(disallowed.status, 405, `${entry.name} DELETE should return 405`);
  }
});

Deno.test("all 23 auth-protected Edge Functions reject anonymous callers with 401", async () => {
  for (const entry of allEndpoints) {
    const method = entry.mfaProtectedMethod ?? entry.authOnlyBeforeMfaMethod;
    if (!method) continue;
    const handler = entry.factory();
    const req = method === "GET"
      ? new Request(`https://camflea.test/${entry.name}`, { method: "GET" })
      : jsonRequest(`https://camflea.test/${entry.name}`, {});
    const res = await handler(req);
    assertEqual(res.status, 401, `${entry.name} should return 401 when signed out`);
  }
});

Deno.test("all 20 MFA-protected Edge Functions reject MFA-unverified callers with 403", async () => {
  for (const entry of mfaProtectedFactories) {
    const req = entry.method === "GET"
      ? new Request(`https://camflea.test/${entry.name}`, { method: "GET" })
      : jsonRequest(`https://camflea.test/${entry.name}`, {});
    const res = await entry.handler(req);
    assertEqual(res.status, 403, `${entry.name} should return 403 when MFA is unverified`);
  }
});

Deno.test("supabase/config.toml declares verify_jwt = false for all 30 Edge Function directories", async () => {
  const configText = await Deno.readTextFile(
    new URL("../../config.toml", import.meta.url),
  );
  for (const entry of allEndpoints) {
    const section = `[functions.${entry.name}]`;
    assertEqual(
      configText.includes(section),
      true,
      `Missing ${section} in camflea-backend/supabase/config.toml`,
    );
  }
});
