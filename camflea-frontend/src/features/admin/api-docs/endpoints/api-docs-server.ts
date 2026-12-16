import type { ApiEndpointSpec } from "../api-docs-types";

export const serverEndpoints: ApiEndpointSpec[] = [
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
        {
          name: "firstName",
          type: "string",
          required: true,
          description: "First name.",
          constraints: "1..80 chars",
        },
        {
          name: "lastName",
          type: "string",
          required: true,
          description: "Last name.",
          constraints: "1..80 chars",
        },
        {
          name: "school",
          type: "string | null",
          required: false,
          description: "School name.",
          constraints: "max 160 chars",
        },
        {
          name: "program",
          type: "string | null",
          required: false,
          description: "Program/major.",
          constraints: "max 160 chars",
        },
        {
          name: "yearLevel",
          type: "string | null",
          required: false,
          description: "Year level.",
          constraints: "max 80 chars",
        },
        {
          name: "bio",
          type: "string | null",
          required: false,
          description: "Short bio.",
          constraints: "max 1000 chars",
        },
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
