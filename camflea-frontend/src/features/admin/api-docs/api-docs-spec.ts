import { authEndpoints } from "@/features/admin/api-docs/endpoints/api-docs-auth";
import { listingsEndpoints } from "@/features/admin/api-docs/endpoints/api-docs-listings";
import { marketplaceEndpoints } from "@/features/admin/api-docs/endpoints/api-docs-marketplace";
import { messagesEndpoints } from "@/features/admin/api-docs/endpoints/api-docs-messages";
import { profilesEndpoints } from "@/features/admin/api-docs/endpoints/api-docs-profiles";
import { safetyEndpoints } from "@/features/admin/api-docs/endpoints/api-docs-safety";
import { serverEndpoints } from "@/features/admin/api-docs/endpoints/api-docs-server";
import { storageEndpoints } from "@/features/admin/api-docs/endpoints/api-docs-storage";
import { transactionsEndpoints } from "@/features/admin/api-docs/endpoints/api-docs-transactions";

import type { ApiEndpointSpec, ApiTag } from "./api-docs-types";
export type {
  ApiMethod,
  ApiAuthLevel,
  ApiTag,
  ApiParamSpec,
  ApiFieldSpec,
  ApiResponseSpec,
  ApiEndpointSpec,
} from "./api-docs-types";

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
  ...authEndpoints,
  ...marketplaceEndpoints,
  ...listingsEndpoints,
  ...transactionsEndpoints,
  ...messagesEndpoints,
  ...profilesEndpoints,
  ...storageEndpoints,
  ...safetyEndpoints,
  ...serverEndpoints,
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
