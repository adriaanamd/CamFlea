import type { ApiEndpointSpec } from "../api-docs-types";

export const marketplaceEndpoints: ApiEndpointSpec[] = [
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
    sourceFile: "camflea-backend/supabase/functions/marketplace-bootstrap/handler.ts",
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
    summary: "Fetch department-weighted tiered hybrid ranked listing feed",
    description:
      "Applies strict priority tiers for signed-in students with a recognized department (`ccs`, `cba`, `ceas`, `cahs`, `chtm`). Cold-start users see dept-posted -> dept-related -> rest. Returning users with transaction history see pref+dept-posted -> pref+dept-related -> non-pref+dept-posted -> non-pref+dept-related -> pref+other -> rest. Within each tier, listings are ranked by content-based similarity, collaborative/community signals (`marketplace_intelligence_signals`, cached 30s per viewer), freshness decay, and pinned/verified boosts. Excludes the viewer's own listings.",
    auth: "optional",
    clientMethod: "camfleaApi.landingListings() / camfleaApi.browseListings()",
    sourceFile: "camflea-backend/supabase/functions/intelligence-feed/handler.ts",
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
              department: "ccs",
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
    sourceFile: "camflea-backend/supabase/functions/listings-list/handler.ts",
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
    sourceFile: "camflea-backend/supabase/functions/help-answer/index.ts",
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
];
