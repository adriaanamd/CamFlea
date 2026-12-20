import type { ApiEndpointSpec } from "../api-docs-types";

export const messagesEndpoints: ApiEndpointSpec[] = [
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
    sourceFile: "camflea-backend/supabase/functions/messages-list/index.ts",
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
      {
        status: 400,
        description: "Invalid participant UUID",
        example: { error: "Invalid participant." },
      },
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
    sourceFile: "camflea-backend/supabase/functions/messages-send/handler.ts",
    rpcsAndTables: ["storage:message-photos", "rpc:marketplace_send_message"],
    kind: "edge-function",
    contentType: "application/json",
    requestBody: {
      required: true,
      description:
        "Recipient UUID, message body, optional listing context, and optional `photos` files in multipart mode.",
      contentType: "application/json",
      fields: [
        {
          name: "recipientId",
          type: "string (uuid)",
          required: true,
          description: "Recipient user UUID.",
        },
        {
          name: "body",
          type: "string",
          required: true,
          description: "Message text.",
          constraints: "1..2000 chars",
        },
        {
          name: "listingId",
          type: "string (uuid)",
          required: false,
          description: "Optional listing UUID for item context.",
        },
        {
          name: "photos",
          type: "File[] (multipart only)",
          required: false,
          description: "Up to 5 JPEG, PNG, or WebP files (<= 5 MB each).",
        },
      ],
      example: {
        recipientId: "55555555-5555-4555-8555-555555555555",
        body: "Hi! Can we meet at the Engineering lobby at 3 PM?",
      },
    },
    responses: [
      { status: 200, description: "Message sent", example: { ok: true } },
      {
        status: 400,
        description: "Validation or image signature error",
        example: { error: "Choose JPEG, PNG, or WebP photos up to 5 MB each." },
      },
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
    sourceFile: "camflea-backend/supabase/functions/messages-mark-read/index.ts",
    rpcsAndTables: ["rpc:marketplace_mark_thread_read"],
    kind: "edge-function",
    contentType: "application/json",
    requestBody: {
      required: true,
      description: "Sender UUID whose messages should be marked read.",
      contentType: "application/json",
      fields: [
        {
          name: "senderId",
          type: "string (uuid)",
          required: true,
          description: "Sender user UUID.",
          constraints: "max 64 chars",
        },
      ],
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
    sourceFile: "camflea-backend/supabase/functions/notifications-read/handler.ts",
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
        {
          name: "all",
          type: "boolean",
          required: false,
          description: "Set `true` to mark all notifications read.",
        },
        {
          name: "id",
          type: "string (uuid)",
          required: false,
          description: "Notification UUID when `all` is not `true`.",
        },
      ],
      example: { all: true },
    },
    responses: [
      { status: 200, description: "Notifications updated", example: { ok: true } },
      { status: 401, description: "Not signed in", example: { error: "Sign in to continue." } },
    ],
  },
];
