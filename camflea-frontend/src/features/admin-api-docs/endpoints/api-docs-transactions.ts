import type { ApiEndpointSpec } from "../api-docs-types";

export const transactionsEndpoints: ApiEndpointSpec[] = [
  // ---- Transactions & Feedback --------------------------------------------
  {
    id: "transactions-cart-add-post",
    functionName: "transactions-cart-add",
    path: "/functions/v1/transactions-cart-add",
    method: "POST",
    tag: "Transactions & Feedback",
    summary: "Add an available listing to the buyer's cart",
    description:
      "Calls `marketplace_add_to_cart` RPC to create a cart transaction for the listing.",
    auth: "authenticated",
    clientMethod: "camfleaApi.addToCart(listingId)",
    sourceFile: "camflea-backend/supabase/functions/transactions-cart-add/handler.ts",
    rpcsAndTables: ["rpc:marketplace_add_to_cart"],
    kind: "edge-function",
    contentType: "application/json",
    requestBody: {
      required: true,
      description: "Listing ID to add to cart.",
      contentType: "application/json",
      fields: [
        {
          name: "listingId",
          type: "string",
          required: true,
          description: "Listing UUID.",
          constraints: "max 64 chars",
        },
      ],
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
    description:
      "Calls `marketplace_request_purchase` RPC to transition a cart item into a pending purchase request.",
    auth: "authenticated",
    clientMethod: "camfleaApi.requestPurchase(transactionId)",
    sourceFile: "camflea-backend/supabase/functions/transactions-request/handler.ts",
    rpcsAndTables: ["rpc:marketplace_request_purchase"],
    kind: "edge-function",
    contentType: "application/json",
    requestBody: {
      required: true,
      description: "Transaction ID to request.",
      contentType: "application/json",
      fields: [
        {
          name: "transactionId",
          type: "string",
          required: true,
          description: "Transaction UUID.",
          constraints: "max 64 chars",
        },
      ],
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
    sourceFile: "camflea-backend/supabase/functions/transactions-transition/handler.ts",
    rpcsAndTables: ["rpc:marketplace_transition_transaction"],
    kind: "edge-function",
    contentType: "application/json",
    requestBody: {
      required: true,
      description: "Transaction ID, workflow action, and optional reason.",
      contentType: "application/json",
      fields: [
        {
          name: "transactionId",
          type: "string",
          required: true,
          description: "Transaction UUID.",
          constraints: "max 64 chars",
        },
        {
          name: "action",
          type: "string",
          required: true,
          description: "Transition action (`accept`, `decline`, `cancel`, `received`, `complete`).",
          constraints: "max 32 chars",
        },
        {
          name: "reason",
          type: "string",
          required: false,
          description: "Optional cancellation/decline reason.",
          constraints: "max 500 chars",
        },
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
    description:
      "Calls `seller_reviews` RPC to fetch ratings and review messages for a seller UUID.",
    auth: "authenticated",
    clientMethod: "camfleaApi.sellerReviews(sellerId)",
    sourceFile: "camflea-backend/supabase/functions/feedback/index.ts",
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
          reviews: [
            { rating: 5, message: "Quick campus meet-up!", created_at: "2026-12-01T08:00:00Z" },
          ],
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
    description:
      "Calls `submit_purchase_feedback` RPC with an integer rating (1–5) and optional review message.",
    auth: "authenticated",
    clientMethod: "camfleaApi.submitFeedback(transactionId, rating, message)",
    sourceFile: "camflea-backend/supabase/functions/feedback/index.ts",
    rpcsAndTables: ["rpc:submit_purchase_feedback"],
    kind: "edge-function",
    contentType: "application/json",
    requestBody: {
      required: true,
      description: "Completed transaction UUID, star rating, and optional comment.",
      contentType: "application/json",
      fields: [
        {
          name: "transactionId",
          type: "string",
          required: true,
          description: "Completed transaction UUID.",
          constraints: "max 64 chars",
        },
        {
          name: "rating",
          type: "integer",
          required: true,
          description: "Star rating from 1 to 5.",
          constraints: "1..5",
        },
        {
          name: "message",
          type: "string",
          required: false,
          description: "Optional public comment.",
          constraints: "max 1000 chars",
        },
      ],
      example: {
        transactionId: "33333333-3333-4333-8333-333333333333",
        rating: 5,
        message: "Smooth hand-off at the library!",
      },
    },
    responses: [
      { status: 200, description: "Feedback recorded", example: { ok: true } },
      {
        status: 400,
        description: "Invalid rating or transaction",
        example: { error: "Choose a rating from 1 to 5." },
      },
    ],
  },
];
