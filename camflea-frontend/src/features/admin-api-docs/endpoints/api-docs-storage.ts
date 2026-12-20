import type { ApiEndpointSpec } from "../api-docs-types";

export const storageEndpoints: ApiEndpointSpec[] = [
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
    sourceFile: "camflea-backend/supabase/functions/storage-upload-urls/handler.ts",
    rpcsAndTables: ["storage:camflea-listings"],
    kind: "edge-function",
    contentType: "application/json",
    requestBody: {
      required: true,
      description: "Target listing UUID and filenames to sign.",
      contentType: "application/json",
      fields: [
        { name: "listingId", type: "string (uuid)", required: true, description: "Listing UUID." },
        {
          name: "fileNames",
          type: "string[]",
          required: true,
          description: "Up to 5 filenames with `.jpg`, `.jpeg`, `.png`, or `.webp` extensions.",
        },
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
          uploads: [{ path: "11111111-.../22222222-.../uuid.webp", token: "signed-upload-token" }],
        },
      },
      {
        status: 400,
        description: "Unsupported file type or invalid listingId",
        example: { error: "Only JPEG, PNG, or WebP listing images are supported." },
      },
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
    sourceFile: "camflea-backend/supabase/functions/storage-signed-urls/handler.ts",
    rpcsAndTables: ["storage:camflea-listings"],
    kind: "edge-function",
    contentType: "application/json",
    requestBody: {
      required: true,
      description: "Storage paths to sign.",
      contentType: "application/json",
      fields: [
        {
          name: "paths",
          type: "string[]",
          required: true,
          description: "Up to 50 storage object paths.",
        },
      ],
      example: { paths: ["11111111-1111-4111-8111-111111111111/avatar/example.png"] },
    },
    responses: [
      {
        status: 200,
        description: "Map of object path to signed URL",
        example: {
          "11111111-1111-4111-8111-111111111111/avatar/example.png":
            "https://example.supabase.co/storage/v1/object/sign/...",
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
    sourceFile: "camflea-backend/supabase/functions/storage-remove-uploads/handler.ts",
    rpcsAndTables: ["storage:camflea-listings"],
    kind: "edge-function",
    contentType: "application/json",
    requestBody: {
      required: true,
      description: "Paths to delete from user namespace.",
      contentType: "application/json",
      fields: [
        {
          name: "paths",
          type: "string[]",
          required: true,
          description: "Up to 5 storage paths owned by the caller.",
        },
      ],
      example: { paths: [] },
    },
    responses: [
      { status: 200, description: "Cleanup completed", example: { ok: true } },
      { status: 401, description: "Not signed in", example: { error: "Sign in to continue." } },
    ],
  },
];
