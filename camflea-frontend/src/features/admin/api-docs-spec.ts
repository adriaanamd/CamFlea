export type ApiMethod = "GET" | "POST";

export type ApiAuthLevel = "public" | "optional" | "authenticated" | "staff" | "admin";

export type ApiTag =
  | "Auth & Security"
  | "Marketplace & Feed"
  | "Listings"
  | "Transactions & Feedback"
  | "Messages & Notifications"
  | "Profiles"
  | "Storage"
  | "Trust, Safety & Admin"
  | "Server Functions";

export type ApiParamSpec = {
  name: string;
  in: "query";
  type: string;
  required: boolean;
  description: string;
  example?: string;
  enumValues?: string[];
};

export type ApiFieldSpec = {
  name: string;
  type: string;
  required: boolean;
  description: string;
  constraints?: string;
};

export type ApiResponseSpec = {
  status: number;
  description: string;
  example?: unknown;
};

export type ApiEndpointSpec = {
  id: string;
  functionName: string;
  path: string;
  method: ApiMethod;
  tag: ApiTag;
  summary: string;
  description: string;
  auth: ApiAuthLevel;
  mfaNote?: string;
  clientMethod?: string;
  sourceFile: string;
  rpcsAndTables: string[];
  kind: "edge-function" | "server-function";
  contentType?: "application/json" | "multipart/form-data";
  queryParams?: ApiParamSpec[];
  requestBody?: {
    required: boolean;
    description: string;
    contentType: "application/json" | "multipart/form-data";
    fields: ApiFieldSpec[];
    example: unknown;
  };
  responses: ApiResponseSpec[];
};

export const CAMFLEA_API_TAGS: { name: ApiTag; description: string }[] = [
  {
    name: "Auth & Security",
    description:
      "Session inspection, role flags, account moderation snapshot, and email-based MFA challenge/verification endpoints.",
  },
  {
    name: "Marketplace & Feed",
    description:
      "Initial marketplace hydration, hybrid CBF/collaborative ranked feeds, and interactive help assistant.",
  },
  {
    name: "Listings",
    description:
      "Listing retrieval, creation, owner edits/removal, and listing watch subscriptions.",
  },
  {
    name: "Transactions & Feedback",
    description:
      "Cart additions, purchase requests, transaction lifecycle transitions, and buyer ratings/reviews.",
  },
  {
    name: "Messages & Notifications",
    description:
      "Student-to-student messaging with photo attachments, thread read state, and notification read tracking.",
  },
  {
    name: "Profiles",
    description:
      "Student display-name lookup, public student storefront profiles, and owner profile/avatar updates.",
  },
  {
    name: "Storage",
    description:
      "Short-lived signed upload URLs, batch signed read URLs, and orphan upload cleanup for `camflea-listings`.",
  },
  {
    name: "Trust, Safety & Admin",
    description:
      "Safety report submissions, staff evidence access, report moderation queue, and full admin workspace actions.",
  },
  {
    name: "Server Functions",
    description:
      "TanStack Start server-side RPCs running under the frontend server runtime with Supabase auth middleware.",
  },
];

export const CAMFLEA_API_ENDPOINTS: ApiEndpointSpec[] = [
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
    sourceFile: "camflea-supabase/functions/auth-session/handler.ts",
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
    sourceFile: "camflea-supabase/functions/mfa-email-settings/handler.ts",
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
    sourceFile: "camflea-supabase/functions/mfa-email-settings/handler.ts",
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
    sourceFile: "camflea-supabase/functions/mfa-email-challenge/handler.ts",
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
    sourceFile: "camflea-supabase/functions/mfa-email-verify/handler.ts",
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

  // ---- Marketplace & Feed -------------------------------------------------
  {
    id: "marketplace-bootstrap-get",
    functionName: "marketplace-bootstrap",
    path: "/functions/v1/marketplace-bootstrap",
    method: "GET",
    tag: "Marketplace & Feed",
    summary: "Bootstrap listings, profiles, transactions, notifications, and messages",
    description:
      "Hydrates the client marketplace state in parallel. For anonymous or MFA-unverified callers, returns public `listings` with empty private arrays and `userId: null`.",
    auth: "optional",
    clientMethod: "camfleaApi.bootstrap()",
    sourceFile: "camflea-supabase/functions/marketplace-bootstrap/handler.ts",
    rpcsAndTables: [
      "marketplace_listings",
      "marketplace_transactions",
      "marketplace_notifications",
      "marketplace_messages",
      "marketplace_feedback",
      "student_profiles",
    ],
    kind: "edge-function",
    responses: [
      {
        status: 200,
        description: "Bootstrap bundle",
        example: {
          userId: "11111111-1111-4111-8111-111111111111",
          profile: { user_id: "11111111-1111-4111-8111-111111111111", first_name: "Ari" },
          profiles: {},
          listings: [],
          transactions: [],
          notifications: [],
          messages: [],
        },
      },
    ],
  },
  {
    id: "intelligence-feed-get",
    functionName: "intelligence-feed",
    path: "/functions/v1/intelligence-feed",
    method: "GET",
    tag: "Marketplace & Feed",
    summary: "Fetch hybrid content-based & collaborative ranked listing feed",
    description:
      "Scores listings using content-based similarity, collaborative/community signals (`marketplace_intelligence_signals`, cached 30s per viewer), freshness decay, and pinned/verified boosts. Excludes the viewer's own listings.",
    auth: "optional",
    clientMethod: "camfleaApi.landingListings() / camfleaApi.browseListings()",
    sourceFile: "camflea-supabase/functions/intelligence-feed/handler.ts",
    rpcsAndTables: [
      "marketplace_listings",
      "student_profiles",
      "rpc:marketplace_intelligence_signals",
    ],
    kind: "edge-function",
    queryParams: [
      {
        name: "scope",
        in: "query",
        type: "string",
        required: false,
        description:
          "`landing` returns up to 60 available listings as an array; `browse` (default) returns up to 500 listings plus a `sellers` lookup map.",
        example: "browse",
        enumValues: ["landing", "browse"],
      },
    ],
    responses: [
      {
        status: 200,
        description: "Ranked listings (`scope=browse` object or `scope=landing` array)",
        example: {
          listings: [],
          sellers: {
            "11111111-1111-4111-8111-111111111111": {
              name: "Ari Student",
              school: "Columban College",
            },
          },
        },
      },
      { status: 400, description: "Invalid feed scope", example: { error: "Invalid feed scope." } },
    ],
  },
  {
    id: "listings-list-get",
    functionName: "listings-list",
    path: "/functions/v1/listings-list",
    method: "GET",
    tag: "Marketplace & Feed",
    summary: "Ranked listing feed (legacy path alias for intelligence-feed)",
    description:
      "Historical Edge Function path re-exporting `createIntelligenceFeedHandler` so legacy clients receive identical ranked feed behavior.",
    auth: "optional",
    sourceFile: "camflea-supabase/functions/listings-list/handler.ts",
    rpcsAndTables: [
      "marketplace_listings",
      "student_profiles",
      "rpc:marketplace_intelligence_signals",
    ],
    kind: "edge-function",
    queryParams: [
      {
        name: "scope",
        in: "query",
        type: "string",
        required: false,
        description: "Feed scope (`landing` or `browse`). Defaults to `browse`.",
        example: "browse",
        enumValues: ["landing", "browse"],
      },
    ],
    responses: [
      {
        status: 200,
        description: "Ranked listing feed payload",
        example: { listings: [], sellers: {} },
      },
    ],
  },
  {
    id: "help-answer-post",
    functionName: "help-answer",
    path: "/functions/v1/help-answer",
    method: "POST",
    tag: "Marketplace & Feed",
    summary: "Ask CamFlea interactive help assistant",
    description:
      "Matches a student's help question against CamFlea's 13-topic campus marketplace guide using keyword scoring, with optional Groq LLM topic classification when `useAI` is `true` and `GROQ_API_KEY` is configured.",
    auth: "authenticated",
    clientMethod: "camfleaApi.askHelp(question, useAI)",
    sourceFile: "camflea-supabase/functions/help-answer/index.ts",
    rpcsAndTables: ["external:api.groq.com (optional)"],
    kind: "edge-function",
    contentType: "application/json",
    requestBody: {
      required: true,
      description: "Help question and AI fallback toggle.",
      contentType: "application/json",
      fields: [
        {
          name: "question",
          type: "string",
          required: true,
          description: "Student's marketplace question.",
          constraints: "1..400 chars",
        },
        {
          name: "useAI",
          type: "boolean",
          required: false,
          description: "Allow optional Groq LLM topic classification if configured.",
        },
      ],
      example: { question: "How do I cancel a transaction?", useAI: false },
    },
    responses: [
      {
        status: 200,
        description: "Help response",
        example: {
          answer:
            "Open My transactions and choose Cancel on an active transaction. You can include a reason before confirming.",
        },
      },
      { status: 401, description: "Not signed in", example: { error: "Sign in to continue." } },
    ],
  },

  // ---- Listings -----------------------------------------------------------
  {
    id: "listings-get-get",
    functionName: "listings-get",
    path: "/functions/v1/listings-get",
    method: "GET",
    tag: "Listings",
    summary: "Fetch a single listing detail or batch-resolve listing titles",
    description:
      "When `?ids=` is provided, returns a `{ [listingId]: title }` dictionary (up to 100 IDs). When `?id=` is provided, returns `{ listing, seller }` with the seller's display name.",
    auth: "optional",
    clientMethod: "camfleaApi.getListing(id) / camfleaApi.listingTitles(ids)",
    sourceFile: "camflea-supabase/functions/listings-get/handler.ts",
    rpcsAndTables: ["marketplace_listings", "student_profiles"],
    kind: "edge-function",
    queryParams: [
      {
        name: "id",
        in: "query",
        type: "string",
        required: false,
        description: "Single listing UUID (used when `ids` is omitted).",
        example: "22222222-2222-4222-8222-222222222222",
      },
      {
        name: "ids",
        in: "query",
        type: "string",
        required: false,
        description: "Comma-separated list of up to 100 listing UUIDs for batch title lookup.",
      },
    ],
    responses: [
      {
        status: 200,
        description: "Single listing detail or title dictionary",
        example: {
          listing: {
            id: "22222222-2222-4222-8222-222222222222",
            title: "Calculus textbook",
            status: "available",
          },
          seller: "Ari Student",
        },
      },
      { status: 400, description: "Invalid listing id", example: { error: "Invalid listing id." } },
    ],
  },
  {
    id: "listings-create-post",
    functionName: "listings-create",
    path: "/functions/v1/listings-create",
    method: "POST",
    tag: "Listings",
    summary: "Create a new marketplace listing",
    description:
      "Inserts a listing owned by the authenticated user into `marketplace_listings`. Supports `single`, `range`, or `hidden` pricing and up to 5 uploaded photo storage paths.",
    auth: "authenticated",
    clientMethod: "camfleaApi.createListing(input)",
    sourceFile: "camflea-supabase/functions/listings-create/handler.ts",
    rpcsAndTables: ["marketplace_listings"],
    kind: "edge-function",
    contentType: "application/json",
    requestBody: {
      required: true,
      description: "Listing details and pre-uploaded storage paths.",
      contentType: "application/json",
      fields: [
        { name: "id", type: "string", required: false, description: "Optional client UUID.", constraints: "max 64 chars" },
        { name: "title", type: "string", required: true, description: "Listing title.", constraints: "1..100 chars" },
        { name: "description", type: "string", required: true, description: "Item description.", constraints: "1..1500 chars" },
        { name: "category", type: "string", required: true, description: "Marketplace category.", constraints: "1..100 chars" },
        { name: "condition", type: "string", required: true, description: "Item condition (`New`, `Like new`, `Good`, `Fair`).", constraints: "1..50 chars" },
        { name: "meetingPlace", type: "string", required: true, description: "Campus meet-up location.", constraints: "1..200 chars" },
        { name: "priceType", type: "string", required: true, description: "`single`, `range`, or `hidden`." },
        { name: "price", type: "number | null", required: false, description: "Required when `priceType` is `single`." },
        { name: "priceMin", type: "number | null", required: false, description: "Min price when `priceType` is `range`." },
        { name: "priceMax", type: "number | null", required: false, description: "Max price when `priceType` is `range`." },
        { name: "photos", type: "string[]", required: true, description: "Array of up to 5 storage paths." },
      ],
      example: {
        title: "Engineering Calculus 9th Ed",
        description: "Clean pages, no highlights.",
        category: "Books & School Supplies",
        condition: "Good",
        meetingPlace: "Main Library Lobby",
        priceType: "single",
        price: 450,
        priceMin: null,
        priceMax: null,
        photos: [],
      },
    },
    responses: [
      { status: 201, description: "Listing created", example: { id: "22222222-2222-4222-8222-222222222222" } },
      { status: 400, description: "Validation or RLS failure", example: { error: "Invalid title." } },
      { status: 401, description: "Not signed in", example: { error: "Sign in to continue." } },
    ],
  },
  {
    id: "listings-manage-post",
    functionName: "listings-manage",
    path: "/functions/v1/listings-manage",
    method: "POST",
    tag: "Listings",
    summary: "Edit or remove an owned listing",
    description:
      "Calls `change_owned_listing` RPC to either update an existing listing (`action: 'edit'`) or remove it (`action: 'remove'`).",
    auth: "authenticated",
    clientMethod: "camfleaApi.editListing(...) / camfleaApi.removeListing(id)",
    sourceFile: "camflea-supabase/functions/listings-manage/index.ts",
    rpcsAndTables: ["rpc:change_owned_listing"],
    kind: "edge-function",
    contentType: "application/json",
    requestBody: {
      required: true,
      description: "Action (`edit` or `remove`), listing ID, and updated fields when editing.",
      contentType: "application/json",
      fields: [
        { name: "id", type: "string", required: true, description: "Listing UUID.", constraints: "max 64 chars" },
        { name: "action", type: "string", required: true, description: "`edit` or `remove`." },
        { name: "title", type: "string", required: false, description: "Required for `edit`.", constraints: "max 120 chars" },
        { name: "description", type: "string", required: false, description: "Required for `edit`.", constraints: "max 5000 chars" },
        { name: "meetingPlace", type: "string", required: false, description: "Required for `edit`.", constraints: "max 160 chars" },
        { name: "category", type: "string", required: false, description: "Required for `edit`." },
        { name: "condition", type: "string", required: false, description: "Required for `edit`." },
        { name: "photos", type: "string[]", required: false, description: "Up to 5 photo paths for `edit`." },
        { name: "priceType", type: "string", required: false, description: "`single`, `range`, or `hidden`." },
        { name: "media", type: "Record<string, { mime: string; size: number }>", required: false, description: "Optional upload metadata map." },
      ],
      example: {
        id: "22222222-2222-4222-8222-222222222222",
        action: "remove",
      },
    },
    responses: [
      { status: 200, description: "Listing updated or removed", example: { ok: true } },
      { status: 400, description: "Invalid action or price", example: { error: "Invalid price." } },
    ],
  },
  {
    id: "listing-watch-get",
    functionName: "listing-watch",
    path: "/functions/v1/listing-watch",
    method: "GET",
    tag: "Listings",
    summary: "Check whether the signed-in user is watching a listing",
    description:
      "Queries `marketplace_listing_watchers` for `(listing_id, watcher_id)` and returns `{ watching: boolean }`.",
    auth: "authenticated",
    clientMethod: "camfleaApi.listingWatch(listingId, 'status')",
    sourceFile: "camflea-supabase/functions/listing-watch/handler.ts",
    rpcsAndTables: ["marketplace_listing_watchers"],
    kind: "edge-function",
    queryParams: [
      {
        name: "id",
        in: "query",
        type: "string (uuid)",
        required: true,
        description: "Listing UUID to check watch state for.",
        example: "22222222-2222-4222-8222-222222222222",
      },
    ],
    responses: [
      { status: 200, description: "Watch status", example: { watching: true } },
      { status: 400, description: "Invalid listing id", example: { error: "Invalid listing id." } },
    ],
  },
  {
    id: "listing-watch-post",
    functionName: "listing-watch",
    path: "/functions/v1/listing-watch",
    method: "POST",
    tag: "Listings",
    summary: "Subscribe or unsubscribe from a listing's price/status alerts",
    description:
      "Invokes `marketplace_watch_listing` or `marketplace_unwatch_listing` RPC for the authenticated student.",
    auth: "authenticated",
    clientMethod: "camfleaApi.listingWatch(listingId, 'subscribe' | 'unsubscribe')",
    sourceFile: "camflea-supabase/functions/listing-watch/handler.ts",
    rpcsAndTables: ["rpc:marketplace_watch_listing", "rpc:marketplace_unwatch_listing"],
    kind: "edge-function",
    contentType: "application/json",
    requestBody: {
      required: true,
      description: "Target listing UUID and watch action.",
      contentType: "application/json",
      fields: [
        { name: "listingId", type: "string (uuid)", required: true, description: "Listing UUID." },
        { name: "action", type: "string", required: false, description: "`subscribe` (default) or `unsubscribe`." },
      ],
      example: { listingId: "22222222-2222-4222-8222-222222222222", action: "subscribe" },
    },
    responses: [
      { status: 200, description: "Watch state updated", example: { ok: true, watching: true } },
      { status: 400, description: "Invalid listing ID or action", example: { error: "Invalid watch action." } },
    ],
  },

  // ---- Transactions & Feedback --------------------------------------------
  {
    id: "transactions-cart-add-post",
    functionName: "transactions-cart-add",
    path: "/functions/v1/transactions-cart-add",
    method: "POST",
    tag: "Transactions & Feedback",
    summary: "Add an available listing to the buyer's cart",
    description: "Calls `marketplace_add_to_cart` RPC to create a cart transaction for the listing.",
    auth: "authenticated",
    clientMethod: "camfleaApi.addToCart(listingId)",
    sourceFile: "camflea-supabase/functions/transactions-cart-add/handler.ts",
    rpcsAndTables: ["rpc:marketplace_add_to_cart"],
    kind: "edge-function",
    contentType: "application/json",
    requestBody: {
      required: true,
      description: "Listing ID to add to cart.",
      contentType: "application/json",
      fields: [{ name: "listingId", type: "string", required: true, description: "Listing UUID.", constraints: "max 64 chars" }],
      example: { listingId: "22222222-2222-4222-8222-222222222222" },
    },
    responses: [
      { status: 200, description: "Added to cart", example: { ok: true } },
      { status: 401, description: "Not signed in", example: { error: "Sign in to continue." } },
    ],
  },
  {
    id: "transactions-request-post",
    functionName: "transactions-request",
    path: "/functions/v1/transactions-request",
    method: "POST",
    tag: "Transactions & Feedback",
    summary: "Send a purchase request for a cart transaction",
    description: "Calls `marketplace_request_purchase` RPC to transition a cart item into a pending purchase request.",
    auth: "authenticated",
    clientMethod: "camfleaApi.requestPurchase(transactionId)",
    sourceFile: "camflea-supabase/functions/transactions-request/handler.ts",
    rpcsAndTables: ["rpc:marketplace_request_purchase"],
    kind: "edge-function",
    contentType: "application/json",
    requestBody: {
      required: true,
      description: "Transaction ID to request.",
      contentType: "application/json",
      fields: [{ name: "transactionId", type: "string", required: true, description: "Transaction UUID.", constraints: "max 64 chars" }],
      example: { transactionId: "33333333-3333-4333-8333-333333333333" },
    },
    responses: [
      { status: 200, description: "Purchase request submitted", example: { ok: true } },
      { status: 401, description: "Not signed in", example: { error: "Sign in to continue." } },
    ],
  },
  {
    id: "transactions-transition-post",
    functionName: "transactions-transition",
    path: "/functions/v1/transactions-transition",
    method: "POST",
    tag: "Transactions & Feedback",
    summary: "Advance or cancel an active transaction",
    description:
      "Calls `marketplace_transition_transaction` RPC with an action (`accept`, `decline`, `cancel`, `received`, `complete`) and optional cancellation reason.",
    auth: "authenticated",
    clientMethod: "camfleaApi.transitionTransaction(transactionId, action, reason)",
    sourceFile: "camflea-supabase/functions/transactions-transition/handler.ts",
    rpcsAndTables: ["rpc:marketplace_transition_transaction"],
    kind: "edge-function",
    contentType: "application/json",
    requestBody: {
      required: true,
      description: "Transaction ID, workflow action, and optional reason.",
      contentType: "application/json",
      fields: [
        { name: "transactionId", type: "string", required: true, description: "Transaction UUID.", constraints: "max 64 chars" },
        { name: "action", type: "string", required: true, description: "Transition action (`accept`, `decline`, `cancel`, `received`, `complete`).", constraints: "max 32 chars" },
        { name: "reason", type: "string", required: false, description: "Optional cancellation/decline reason.", constraints: "max 500 chars" },
      ],
      example: {
        transactionId: "33333333-3333-4333-8333-333333333333",
        action: "accept",
      },
    },
    responses: [
      { status: 200, description: "Transaction updated", example: { ok: true } },
      { status: 400, description: "Invalid transition", example: { error: "Invalid action." } },
    ],
  },
  {
    id: "feedback-get",
    functionName: "feedback",
    path: "/functions/v1/feedback",
    method: "GET",
    tag: "Transactions & Feedback",
    summary: "List public ratings & reviews for a seller",
    description: "Calls `seller_reviews` RPC to fetch ratings and review messages for a seller UUID.",
    auth: "authenticated",
    clientMethod: "camfleaApi.sellerReviews(sellerId)",
    sourceFile: "camflea-supabase/functions/feedback/index.ts",
    rpcsAndTables: ["rpc:seller_reviews"],
    kind: "edge-function",
    queryParams: [
      {
        name: "sellerId",
        in: "query",
        type: "string (uuid)",
        required: true,
        description: "Seller user UUID.",
        example: "11111111-1111-4111-8111-111111111111",
      },
    ],
    responses: [
      {
        status: 200,
        description: "Seller reviews list",
        example: {
          reviews: [{ rating: 5, message: "Quick campus meet-up!", created_at: "2026-12-01T08:00:00Z" }],
        },
      },
      { status: 400, description: "Missing sellerId", example: { error: "Seller required" } },
    ],
  },
  {
    id: "feedback-post",
    functionName: "feedback",
    path: "/functions/v1/feedback",
    method: "POST",
    tag: "Transactions & Feedback",
    summary: "Submit buyer feedback for a completed transaction",
    description: "Calls `submit_purchase_feedback` RPC with an integer rating (1–5) and optional review message.",
    auth: "authenticated",
    clientMethod: "camfleaApi.submitFeedback(transactionId, rating, message)",
    sourceFile: "camflea-supabase/functions/feedback/index.ts",
    rpcsAndTables: ["rpc:submit_purchase_feedback"],
    kind: "edge-function",
    contentType: "application/json",
    requestBody: {
      required: true,
      description: "Completed transaction UUID, star rating, and optional comment.",
      contentType: "application/json",
      fields: [
        { name: "transactionId", type: "string", required: true, description: "Completed transaction UUID.", constraints: "max 64 chars" },
        { name: "rating", type: "integer", required: true, description: "Star rating from 1 to 5.", constraints: "1..5" },
        { name: "message", type: "string", required: false, description: "Optional public comment.", constraints: "max 1000 chars" },
      ],
      example: {
        transactionId: "33333333-3333-4333-8333-333333333333",
        rating: 5,
        message: "Smooth hand-off at the library!",
      },
    },
    responses: [
      { status: 200, description: "Feedback recorded", example: { ok: true } },
      { status: 400, description: "Invalid rating or transaction", example: { error: "Choose a rating from 1 to 5." } },
    ],
  },

  // ---- Messages & Notifications -------------------------------------------
  {
    id: "messages-list-get",
    functionName: "messages-list",
    path: "/functions/v1/messages-list",
    method: "GET",
    tag: "Messages & Notifications",
    summary: "Fetch user messages with signed photo attachment URLs",
    description:
      "Paginates through `marketplace_messages` for the signed-in user (optionally narrowed to `?participantId=<uuid>`) and signs `message-photos/` attachments with a 1-hour TTL.",
    auth: "authenticated",
    clientMethod: "camfleaApi.messages(participantId)",
    sourceFile: "camflea-supabase/functions/messages-list/index.ts",
    rpcsAndTables: ["marketplace_messages", "storage:message-photos"],
    kind: "edge-function",
    queryParams: [
      {
        name: "participantId",
        in: "query",
        type: "string (uuid)",
        required: false,
        description: "Optional peer user UUID to return only the 1:1 thread.",
      },
    ],
    responses: [
      {
        status: 200,
        description: "Array of messages with resolved attachment URLs",
        example: [
          {
            id: "44444444-4444-4444-8444-444444444444",
            sender_id: "11111111-1111-4111-8111-111111111111",
            recipient_id: "55555555-5555-4555-8555-555555555555",
            listing_id: null,
            body: "Is this still available?",
            attachments: [],
            is_read: false,
            created_at: "2026-12-15T10:00:00Z",
          },
        ],
      },
      { status: 400, description: "Invalid participant UUID", example: { error: "Invalid participant." } },
    ],
  },
  {
    id: "messages-send-post",
    functionName: "messages-send",
    path: "/functions/v1/messages-send",
    method: "POST",
    tag: "Messages & Notifications",
    summary: "Send a direct message with optional photo attachments",
    description:
      "Accepts JSON (`recipientId`, `body`, optional `listingId`) or `multipart/form-data` with up to 5 JPEG/PNG/WebP images (<= 5 MB each, verified via magic-byte signatures). Rolls back uploaded photos if RPC insertion fails.",
    auth: "authenticated",
    clientMethod: "camfleaApi.sendMessage(recipientId, body, listingId, photos)",
    sourceFile: "camflea-supabase/functions/messages-send/handler.ts",
    rpcsAndTables: ["storage:message-photos", "rpc:marketplace_send_message"],
    kind: "edge-function",
    contentType: "application/json",
    requestBody: {
      required: true,
      description: "Recipient UUID, message body, optional listing context, and optional `photos` files in multipart mode.",
      contentType: "application/json",
      fields: [
        { name: "recipientId", type: "string (uuid)", required: true, description: "Recipient user UUID." },
        { name: "body", type: "string", required: true, description: "Message text.", constraints: "1..2000 chars" },
        { name: "listingId", type: "string (uuid)", required: false, description: "Optional listing UUID for item context." },
        { name: "photos", type: "File[] (multipart only)", required: false, description: "Up to 5 JPEG, PNG, or WebP files (<= 5 MB each)." },
      ],
      example: {
        recipientId: "55555555-5555-4555-8555-555555555555",
        body: "Hi! Can we meet at the Engineering lobby at 3 PM?",
      },
    },
    responses: [
      { status: 200, description: "Message sent", example: { ok: true } },
      { status: 400, description: "Validation or image signature error", example: { error: "Choose JPEG, PNG, or WebP photos up to 5 MB each." } },
    ],
  },
  {
    id: "messages-mark-read-post",
    functionName: "messages-mark-read",
    path: "/functions/v1/messages-mark-read",
    method: "POST",
    tag: "Messages & Notifications",
    summary: "Mark a conversation thread from a sender as read",
    description: "Calls `marketplace_mark_thread_read` RPC for the specified `senderId`.",
    auth: "authenticated",
    clientMethod: "camfleaApi.markThreadRead(senderId)",
    sourceFile: "camflea-supabase/functions/messages-mark-read/index.ts",
    rpcsAndTables: ["rpc:marketplace_mark_thread_read"],
    kind: "edge-function",
    contentType: "application/json",
    requestBody: {
      required: true,
      description: "Sender UUID whose messages should be marked read.",
      contentType: "application/json",
      fields: [{ name: "senderId", type: "string (uuid)", required: true, description: "Sender user UUID.", constraints: "max 64 chars" }],
      example: { senderId: "55555555-5555-4555-8555-555555555555" },
    },
    responses: [
      { status: 200, description: "Number of messages marked read", example: 3 },
      { status: 401, description: "Not signed in", example: { error: "Sign in to continue." } },
    ],
  },
  {
    id: "notifications-read-post",
    functionName: "notifications-read",
    path: "/functions/v1/notifications-read",
    method: "POST",
    tag: "Messages & Notifications",
    summary: "Mark one or all marketplace notifications as read",
    description:
      "Calls `marketplace_mark_all_notifications_read` when `all: true`, or `marketplace_mark_notification_read` for a single notification `id`.",
    auth: "authenticated",
    clientMethod: "camfleaApi.markNotificationRead(id) / camfleaApi.markAllNotificationsRead()",
    sourceFile: "camflea-supabase/functions/notifications-read/handler.ts",
    rpcsAndTables: [
      "rpc:marketplace_mark_all_notifications_read",
      "rpc:marketplace_mark_notification_read",
    ],
    kind: "edge-function",
    contentType: "application/json",
    requestBody: {
      required: true,
      description: "Either `{ all: true }` or `{ id: '<notification-uuid>' }`.",
      contentType: "application/json",
      fields: [
        { name: "all", type: "boolean", required: false, description: "Set `true` to mark all notifications read." },
        { name: "id", type: "string (uuid)", required: false, description: "Notification UUID when `all` is not `true`." },
      ],
      example: { all: true },
    },
    responses: [
      { status: 200, description: "Notifications updated", example: { ok: true } },
      { status: 401, description: "Not signed in", example: { error: "Sign in to continue." } },
    ],
  },

  // ---- Profiles -----------------------------------------------------------
  {
    id: "profiles-lookup-get",
    functionName: "profiles-lookup",
    path: "/functions/v1/profiles-lookup",
    method: "GET",
    tag: "Profiles",
    summary: "Batch-resolve student full names via query string",
    description: "Accepts up to 100 comma-separated user UUIDs and returns a `{ [userId]: fullName }` map.",
    auth: "optional",
    sourceFile: "camflea-supabase/functions/profiles-lookup/handler.ts",
    rpcsAndTables: ["student_profiles"],
    kind: "edge-function",
    queryParams: [
      {
        name: "ids",
        in: "query",
        type: "string",
        required: true,
        description: "Comma-separated user UUIDs (max 100).",
        example: "11111111-1111-4111-8111-111111111111",
      },
    ],
    responses: [
      {
        status: 200,
        description: "Map of user ID to display name",
        example: { "11111111-1111-4111-8111-111111111111": "Ari Student" },
      },
    ],
  },
  {
    id: "profiles-lookup-post",
    functionName: "profiles-lookup",
    path: "/functions/v1/profiles-lookup",
    method: "POST",
    tag: "Profiles",
    summary: "Batch-resolve student full names via JSON body",
    description: "Accepts a JSON array of up to 100 user UUIDs and returns a `{ [userId]: fullName }` map.",
    auth: "optional",
    clientMethod: "camfleaApi.profileNames(ids)",
    sourceFile: "camflea-supabase/functions/profiles-lookup/handler.ts",
    rpcsAndTables: ["student_profiles"],
    kind: "edge-function",
    contentType: "application/json",
    requestBody: {
      required: true,
      description: "Array of student UUIDs.",
      contentType: "application/json",
      fields: [{ name: "ids", type: "string[]", required: true, description: "Up to 100 user UUIDs." }],
      example: { ids: ["11111111-1111-4111-8111-111111111111"] },
    },
    responses: [
      {
        status: 200,
        description: "Map of user ID to display name",
        example: { "11111111-1111-4111-8111-111111111111": "Ari Student" },
      },
    ],
  },
  {
    id: "profiles-public-get",
    functionName: "profiles-public-get",
    path: "/functions/v1/profiles-public-get",
    method: "GET",
    tag: "Profiles",
    summary: "Get a student's public profile and status-bucketed listings",
    description:
      "Fetches public profile fields (`user_id`, `first_name`, `last_name`, `school`, `program`, `year_level`, `profile_image`, `bio`) and listings grouped into `available`, `reserved`, and `sold` sections as permitted by RLS.",
    auth: "authenticated",
    clientMethod: "camfleaApi.publicStudentProfile(studentId)",
    sourceFile: "camflea-supabase/functions/profiles-public-get/handler.ts",
    rpcsAndTables: ["student_profiles", "marketplace_listings"],
    kind: "edge-function",
    queryParams: [
      {
        name: "id",
        in: "query",
        type: "string (uuid)",
        required: true,
        description: "Student UUID.",
        example: "11111111-1111-4111-8111-111111111111",
      },
    ],
    responses: [
      {
        status: 200,
        description: "Public student profile and listings",
        example: {
          profile: {
            user_id: "11111111-1111-4111-8111-111111111111",
            first_name: "Ari",
            last_name: "Student",
            school: "Columban College",
            program: "BSIT",
            year_level: "3rd Year",
            profile_image: null,
            bio: "Selling engineering & CS books.",
          },
          listings: [],
          listingSections: { available: [], reserved: [], sold: [] },
        },
      },
      { status: 400, description: "Invalid student id", example: { error: "Invalid student id." } },
    ],
  },
  {
    id: "profiles-update-post",
    functionName: "profiles-update",
    path: "/functions/v1/profiles-update",
    method: "POST",
    tag: "Profiles",
    summary: "Update own student profile and optional avatar photo",
    description:
      "Accepts `multipart/form-data` with profile text fields and an optional `photo` file (JPEG/PNG/WebP <= 5 MB) uploaded to `camflea-listings/<userId>/avatar/`. Cleans up the uploaded avatar if the DB update fails.",
    auth: "authenticated",
    clientMethod: "camfleaApi.updateOwnProfile(formData)",
    sourceFile: "camflea-supabase/functions/profiles-update/index.ts",
    rpcsAndTables: ["student_profiles", "storage:camflea-listings"],
    kind: "edge-function",
    contentType: "multipart/form-data",
    requestBody: {
      required: true,
      description: "Multipart form fields for the student profile.",
      contentType: "multipart/form-data",
      fields: [
        { name: "first_name", type: "string", required: true, description: "First name.", constraints: "1..80 chars" },
        { name: "last_name", type: "string", required: true, description: "Last name.", constraints: "1..80 chars" },
        { name: "program", type: "string", required: false, description: "Academic program.", constraints: "max 160 chars" },
        { name: "school", type: "string", required: false, description: "Campus/school.", constraints: "max 160 chars" },
        { name: "year_level", type: "string", required: false, description: "Year level.", constraints: "max 80 chars" },
        { name: "bio", type: "string", required: false, description: "Profile bio.", constraints: "max 1000 chars" },
        { name: "photo", type: "File (multipart)", required: false, description: "Optional JPEG/PNG/WebP avatar up to 5 MB." },
      ],
      example: {
        first_name: "Ari",
        last_name: "Student",
        school: "Columban College",
        program: "BSIT",
        year_level: "3rd Year",
        bio: "Campus seller",
      },
    },
    responses: [
      { status: 200, description: "Profile updated", example: { ok: true } },
      { status: 400, description: "Validation or file upload error", example: { error: "Choose a JPEG, PNG or WebP photo up to 5 MB." } },
    ],
  },

  // ---- Storage ------------------------------------------------------------
  {
    id: "storage-upload-urls-post",
    functionName: "storage-upload-urls",
    path: "/functions/v1/storage-upload-urls",
    method: "POST",
    tag: "Storage",
    summary: "Create signed upload URLs/tokens for listing photos",
    description:
      "Issues short-lived Supabase Storage upload tokens for up to 5 JPEG, PNG, or WebP files under `<userId>/<listingId>/<uuid>.<ext>` in `camflea-listings`.",
    auth: "authenticated",
    clientMethod: "uploadListingPhotos(listingId, files)",
    sourceFile: "camflea-supabase/functions/storage-upload-urls/handler.ts",
    rpcsAndTables: ["storage:camflea-listings"],
    kind: "edge-function",
    contentType: "application/json",
    requestBody: {
      required: true,
      description: "Target listing UUID and filenames to sign.",
      contentType: "application/json",
      fields: [
        { name: "listingId", type: "string (uuid)", required: true, description: "Listing UUID." },
        { name: "fileNames", type: "string[]", required: true, description: "Up to 5 filenames with `.jpg`, `.jpeg`, `.png`, or `.webp` extensions." },
      ],
      example: {
        listingId: "22222222-2222-4222-8222-222222222222",
        fileNames: ["cover.webp", "detail.jpg"],
      },
    },
    responses: [
      {
        status: 200,
        description: "Signed upload targets",
        example: {
          uploads: [
            { path: "11111111-.../22222222-.../uuid.webp", token: "signed-upload-token" },
          ],
        },
      },
      { status: 400, description: "Unsupported file type or invalid listingId", example: { error: "Only JPEG, PNG, or WebP listing images are supported." } },
    ],
  },
  {
    id: "storage-signed-urls-post",
    functionName: "storage-signed-urls",
    path: "/functions/v1/storage-signed-urls",
    method: "POST",
    tag: "Storage",
    summary: "Batch-sign storage paths for display",
    description:
      "Accepts up to 50 relative storage paths (ignoring `http(s)://` URLs) and returns a `{ [path]: signedUrl }` dictionary with a 1-hour expiry.",
    auth: "optional",
    clientMethod: "camfleaApi.signedUrls(paths) / resolvePhotoUrls(photos)",
    sourceFile: "camflea-supabase/functions/storage-signed-urls/handler.ts",
    rpcsAndTables: ["storage:camflea-listings"],
    kind: "edge-function",
    contentType: "application/json",
    requestBody: {
      required: true,
      description: "Storage paths to sign.",
      contentType: "application/json",
      fields: [{ name: "paths", type: "string[]", required: true, description: "Up to 50 storage object paths." }],
      example: { paths: ["11111111-1111-4111-8111-111111111111/avatar/example.png"] },
    },
    responses: [
      {
        status: 200,
        description: "Map of object path to signed URL",
        example: {
          "11111111-1111-4111-8111-111111111111/avatar/example.png": "https://example.supabase.co/storage/v1/object/sign/...",
        },
      },
    ],
  },
  {
    id: "storage-remove-uploads-post",
    functionName: "storage-remove-uploads",
    path: "/functions/v1/storage-remove-uploads",
    method: "POST",
    tag: "Storage",
    summary: "Remove user-owned uploaded storage objects",
    description:
      "Deletes up to 5 storage paths from `camflea-listings`, filtering paths so callers can only remove objects prefixed with their own `<userId>/`.",
    auth: "authenticated",
    clientMethod: "discardUploads(paths)",
    sourceFile: "camflea-supabase/functions/storage-remove-uploads/handler.ts",
    rpcsAndTables: ["storage:camflea-listings"],
    kind: "edge-function",
    contentType: "application/json",
    requestBody: {
      required: true,
      description: "Paths to delete from user namespace.",
      contentType: "application/json",
      fields: [{ name: "paths", type: "string[]", required: true, description: "Up to 5 storage paths owned by the caller." }],
      example: { paths: [] },
    },
    responses: [
      { status: 200, description: "Cleanup completed", example: { ok: true } },
      { status: 401, description: "Not signed in", example: { error: "Sign in to continue." } },
    ],
  },

  // ---- Trust, Safety & Admin ----------------------------------------------
  {
    id: "reports-submit-post",
    functionName: "reports-submit",
    path: "/functions/v1/reports-submit",
    method: "POST",
    tag: "Trust, Safety & Admin",
    summary: "Submit a safety report against a listing and seller",
    description:
      "Validates report reason against allowed policy categories, prevents self-reporting, verifies listing/seller ownership, optionally uploads up to 5 evidence photos (JPEG/PNG/WebP <= 5 MB) to `report-photo`, and inserts into `marketplace_reports`.",
    auth: "authenticated",
    clientMethod: "camfleaApi.submitReport(...)",
    sourceFile: "camflea-supabase/functions/reports-submit/handler.ts",
    rpcsAndTables: ["marketplace_listings", "marketplace_reports", "storage:report-photo"],
    kind: "edge-function",
    contentType: "application/json",
    requestBody: {
      required: true,
      description: "JSON or `multipart/form-data` report payload with optional `files` evidence.",
      contentType: "application/json",
      fields: [
        { name: "listingId", type: "string (uuid)", required: true, description: "Target listing UUID." },
        { name: "reportedUserId", type: "string (uuid)", required: true, description: "Seller UUID matching the listing." },
        {
          name: "reason",
          type: "string",
          required: true,
          description:
            "One of: `Duplicate`, `Prohibited item`, `Misleading listing`, `Scam or fraud concern`, `Harassment or unsafe behavior`, `Other`.",
        },
        { name: "details", type: "string", required: false, description: "Optional explanation.", constraints: "max 1000 chars" },
        { name: "files", type: "File[] (multipart only)", required: false, description: "Up to 5 evidence images <= 5 MB each." },
      ],
      example: {
        listingId: "22222222-2222-4222-8222-222222222222",
        reportedUserId: "55555555-5555-4555-8555-555555555555",
        reason: "Misleading listing",
        details: "Photos do not match the described condition.",
      },
    },
    responses: [
      { status: 200, description: "Report submitted", example: { ok: true } },
      { status: 400, description: "Invalid reason, self-report, or invalid evidence", example: { error: "Choose a valid report reason." } },
    ],
  },
  {
    id: "report-evidence-get",
    functionName: "report-evidence",
    path: "/functions/v1/report-evidence",
    method: "GET",
    tag: "Trust, Safety & Admin",
    summary: "Staff-only: sign attached evidence URLs for a report",
    description:
      "Requires `admin` or `moderator` role. Reads `marketplace_reports.attachments` and generates 10-minute signed URLs from the `report-photo` bucket.",
    auth: "staff",
    clientMethod: "camfleaApi.reportEvidence(reportId)",
    sourceFile: "camflea-supabase/functions/report-evidence/handler.ts",
    rpcsAndTables: ["rpc:has_role", "marketplace_reports", "storage:report-photo"],
    kind: "edge-function",
    queryParams: [
      {
        name: "reportId",
        in: "query",
        type: "string (uuid)",
        required: true,
        description: "Report UUID.",
        example: "66666666-6666-4666-8666-666666666666",
      },
    ],
    responses: [
      {
        status: 200,
        description: "Signed evidence URLs",
        example: { urls: [{ path: "report-photo/u1/img.jpg", url: "https://..." }] },
      },
      { status: 403, description: "Staff access required", example: { error: "Staff access only." } },
      { status: 404, description: "Report not found", example: { error: "Report not found." } },
    ],
  },
  {
    id: "staff-reports-get",
    functionName: "staff-reports",
    path: "/functions/v1/staff-reports",
    method: "GET",
    tag: "Trust, Safety & Admin",
    summary: "Staff-only: paginated report queue",
    description:
      "Returns 25 reports per page filtered by status. Non-staff callers receive `{ allowed: false, reports: [] }` cleanly on GET.",
    auth: "staff",
    clientMethod: "camfleaApi.staffReports(status, page)",
    sourceFile: "camflea-supabase/functions/staff-reports/handler.ts",
    rpcsAndTables: ["rpc:has_role", "marketplace_reports"],
    kind: "edge-function",
    queryParams: [
      {
        name: "status",
        in: "query",
        type: "string",
        required: false,
        description: "Filter by report status.",
        example: "all",
        enumValues: ["all", "open", "reviewed", "dismissed"],
      },
      {
        name: "page",
        in: "query",
        type: "integer",
        required: false,
        description: "Zero-based page index (0..100, 25 rows/page).",
        example: "0",
      },
    ],
    responses: [
      {
        status: 200,
        description: "Report queue page",
        example: { allowed: true, reports: [] },
      },
      { status: 400, description: "Invalid status or page", example: { error: "Invalid report status." } },
    ],
  },
  {
    id: "staff-reports-post",
    functionName: "staff-reports",
    path: "/functions/v1/staff-reports",
    method: "POST",
    tag: "Trust, Safety & Admin",
    summary: "Staff-only: update report review status",
    description: "Requires `admin` or `moderator` role. Calls `marketplace_review_report` RPC.",
    auth: "staff",
    clientMethod: "camfleaApi.reviewReport(id, status)",
    sourceFile: "camflea-supabase/functions/staff-reports/handler.ts",
    rpcsAndTables: ["rpc:has_role", "rpc:marketplace_review_report"],
    kind: "edge-function",
    contentType: "application/json",
    requestBody: {
      required: true,
      description: "Report UUID and next moderation status.",
      contentType: "application/json",
      fields: [
        { name: "id", type: "string (uuid)", required: true, description: "Report UUID.", constraints: "max 64 chars" },
        { name: "status", type: "string", required: false, description: "`open`, `reviewed` (default), or `dismissed`." },
      ],
      example: { id: "66666666-6666-4666-8666-666666666666", status: "reviewed" },
    },
    responses: [
      { status: 200, description: "Report status updated", example: { ok: true } },
      { status: 403, description: "Staff access required", example: { error: "Staff access only." } },
    ],
  },
  {
    id: "admin-workspace-get",
    functionName: "admin-workspace",
    path: "/functions/v1/admin-workspace",
    method: "GET",
    tag: "Trust, Safety & Admin",
    summary: "Admin-only: load full moderation workspace dataset",
    description:
      "Requires `admin` role (`has_role('admin')`). Runs 4 parallel queries for student profiles (`admin_list_student_profiles`), listings, transactions, and reports.",
    auth: "admin",
    clientMethod: "camfleaApi.adminWorkspace()",
    sourceFile: "camflea-supabase/functions/admin-workspace/handler.ts",
    rpcsAndTables: [
      "rpc:has_role",
      "rpc:admin_list_student_profiles",
      "marketplace_listings",
      "marketplace_transactions",
      "marketplace_reports",
    ],
    kind: "edge-function",
    responses: [
      {
        status: 200,
        description: "Full admin workspace payload",
        example: { users: [], listings: [], transactions: [], reports: [] },
      },
      { status: 403, description: "Administrator access required", example: { error: "Administrator access required." } },
    ],
  },
  {
    id: "admin-workspace-post",
    functionName: "admin-workspace",
    path: "/functions/v1/admin-workspace",
    method: "POST",
    tag: "Trust, Safety & Admin",
    summary: "Admin-only: execute user or listing moderation actions",
    description:
      "Multiplexed admin mutation endpoint supporting `warn` (`admin_warn_user`), `account-status` (`admin_set_account_status`), `listing-flags` (`admin_set_listing_flags`), and `delete-listing` (`admin_delete_listing`).",
    auth: "admin",
    clientMethod: "camfleaApi.adminAction(body)",
    sourceFile: "camflea-supabase/functions/admin-workspace/handler.ts",
    rpcsAndTables: [
      "rpc:has_role",
      "rpc:admin_warn_user",
      "rpc:admin_set_account_status",
      "rpc:admin_set_listing_flags",
      "rpc:admin_delete_listing",
    ],
    kind: "edge-function",
    contentType: "application/json",
    requestBody: {
      required: true,
      description: "Moderation action discriminated by `action`.",
      contentType: "application/json",
      fields: [
        {
          name: "action",
          type: "string",
          required: true,
          description: "`warn`, `account-status`, `listing-flags`, or `delete-listing`.",
        },
        { name: "userId", type: "string (uuid)", required: false, description: "Required for `warn` and `account-status`." },
        { name: "status", type: "string", required: false, description: "For `account-status`: `active`, `restricted`, or `banned`." },
        { name: "restrictionExpiresAt", type: "string (ISO-8601) | null", required: false, description: "Future timestamp when `status === 'restricted'`." },
        { name: "listingId", type: "string (uuid)", required: false, description: "Required for `listing-flags` and `delete-listing`." },
        { name: "isPinned", type: "boolean", required: false, description: "Required for `listing-flags`." },
        { name: "isVerified", type: "boolean", required: false, description: "Required for `listing-flags`." },
        { name: "reason", type: "string", required: false, description: "Optional moderation note.", constraints: "max 500 chars" },
      ],
      example: {
        action: "listing-flags",
        listingId: "22222222-2222-4222-8222-222222222222",
        isPinned: true,
        isVerified: true,
      },
    },
    responses: [
      { status: 200, description: "Moderation action succeeded", example: { success: true } },
      { status: 400, description: "Invalid parameters or past expiration", example: { error: "Invalid administrator action." } },
      { status: 403, description: "Administrator access required", example: { error: "Administrator access required." } },
    ],
  },

  // ---- Server Functions ---------------------------------------------------
  {
    id: "server-update-own-profile",
    functionName: "updateOwnProfile",
    path: "/_serverFn/updateOwnProfile",
    method: "POST",
    tag: "Server Functions",
    summary: "TanStack Start server function: update own student profile",
    description:
      "Server-side TanStack Start RPC guarded by `requireSupabaseAuth` middleware. Validates input with `profileUpdateSchema` (`firstName`, `lastName`, `school`, `program`, `yearLevel`, `bio`) and updates `student_profiles` for `context.userId`. Active UI forms use the `profiles-update` Edge Function instead.",
    auth: "authenticated",
    sourceFile: "camflea-frontend/src/server/profile.ts",
    rpcsAndTables: ["student_profiles", "middleware:requireSupabaseAuth"],
    kind: "server-function",
    contentType: "application/json",
    requestBody: {
      required: true,
      description: "Profile update fields validated by `profileUpdateSchema`.",
      contentType: "application/json",
      fields: [
        { name: "firstName", type: "string", required: true, description: "First name.", constraints: "1..80 chars" },
        { name: "lastName", type: "string", required: true, description: "Last name.", constraints: "1..80 chars" },
        { name: "school", type: "string | null", required: false, description: "School name.", constraints: "max 160 chars" },
        { name: "program", type: "string | null", required: false, description: "Program/major.", constraints: "max 160 chars" },
        { name: "yearLevel", type: "string | null", required: false, description: "Year level.", constraints: "max 80 chars" },
        { name: "bio", type: "string | null", required: false, description: "Short bio.", constraints: "max 1000 chars" },
      ],
      example: {
        firstName: "Ari",
        lastName: "Student",
        school: "Columban College",
        program: "BSIT",
        yearLevel: "3rd Year",
        bio: "Campus seller",
      },
    },
    responses: [
      { status: 200, description: "Profile updated", example: { success: true } },
      { status: 401, description: "Unauthorized", example: { error: "Sign in to continue." } },
    ],
  },
];

export type OpenApiDocument = {
  openapi: "3.1.0";
  info: {
    title: string;
    version: string;
    description: string;
  };
  servers: { url: string; description: string }[];
  tags: { name: string; description: string }[];
  components: {
    securitySchemes: Record<string, unknown>;
  };
  paths: Record<string, Record<string, unknown>>;
};

export function buildOpenApiDocument(
  endpoints: ApiEndpointSpec[] = CAMFLEA_API_ENDPOINTS,
  baseUrl = "/functions/v1",
): OpenApiDocument {
  const paths: Record<string, Record<string, unknown>> = {};

  for (const endpoint of endpoints) {
    const pathKey = endpoint.path;
    const methodKey = endpoint.method.toLowerCase();
    const existing = paths[pathKey] ?? {};

    const parameters = (endpoint.queryParams ?? []).map((param) => ({
      name: param.name,
      in: param.in,
      required: param.required,
      description: param.description,
      schema: {
        type: param.type.includes("integer") ? "integer" : "string",
        ...(param.enumValues ? { enum: param.enumValues } : {}),
      },
      ...(param.example !== undefined ? { example: param.example } : {}),
    }));

    const requestBody = endpoint.requestBody
      ? {
          required: endpoint.requestBody.required,
          description: endpoint.requestBody.description,
          content: {
            [endpoint.requestBody.contentType]: {
              schema: {
                type: "object",
                required: endpoint.requestBody.fields
                  .filter((field) => field.required)
                  .map((field) => field.name),
                properties: Object.fromEntries(
                  endpoint.requestBody.fields.map((field) => [
                    field.name,
                    {
                      type: field.type,
                      description: field.description,
                    },
                  ]),
                ),
              },
              example: endpoint.requestBody.example,
            },
          },
        }
      : undefined;

    const responses = Object.fromEntries(
      endpoint.responses.map((response) => [
        String(response.status),
        {
          description: response.description,
          ...(response.example !== undefined
            ? {
                content: {
                  "application/json": {
                    example: response.example,
                  },
                },
              }
            : {}),
        },
      ]),
    );

    const security =
      endpoint.auth === "public" || endpoint.auth === "optional"
        ? []
        : [{ SupabaseBearerJwt: [], SupabaseApiKey: [] }];

    existing[methodKey] = {
      operationId: endpoint.id,
      tags: [endpoint.tag],
      summary: endpoint.summary,
      description: endpoint.description,
      security,
      ...(parameters.length ? { parameters } : {}),
      ...(requestBody ? { requestBody } : {}),
      responses,
      "x-camflea-auth": endpoint.auth,
      "x-camflea-source": endpoint.sourceFile,
      ...(endpoint.clientMethod ? { "x-camflea-client": endpoint.clientMethod } : {}),
      "x-camflea-resources": endpoint.rpcsAndTables,
    };

    paths[pathKey] = existing;
  }

  return {
    openapi: "3.1.0",
    info: {
      title: "CamFlea Marketplace API",
      version: "1.0.0",
      description:
        "Complete OpenAPI 3.1 specification for CamFlea's Supabase Edge Functions and TanStack Start server functions. All Edge Functions forward the caller's Supabase JWT so Postgres RLS and RPC checks remain authoritative.",
    },
    servers: [
      {
        url: baseUrl,
        description: "Supabase Edge Functions v1 gateway",
      },
    ],
    tags: CAMFLEA_API_TAGS,
    components: {
      securitySchemes: {
        SupabaseBearerJwt: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description: "Supabase Auth access token forwarded to Postgres RLS/RPCs.",
        },
        SupabaseApiKey: {
          type: "apiKey",
          in: "header",
          name: "apikey",
          description: "Supabase project publishable/anon key.",
        },
        CamFleaMfaToken: {
          type: "apiKey",
          in: "header",
          name: "x-camflea-mfa-token",
          description: "Email MFA verification token returned by `mfa-email-verify`.",
        },
      },
    },
    paths,
  };
}
