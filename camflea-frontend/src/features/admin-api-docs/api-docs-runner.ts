import { invokeFunction } from "@/lib/api/transport";
import type { ApiEndpointSpec } from "@/features/admin-api-docs/api-docs-spec";

export type ApiExecutionResult =
  | {
      ok: true;
      status: number;
      durationMs: number;
      data: unknown;
    }
  | {
      ok: false;
      durationMs: number;
      errorMessage: string;
    };

export function getEdgeFunctionsBaseUrl(): string {
  const supabaseUrl =
    (typeof import.meta !== "undefined" && import.meta.env
      ? (import.meta.env["VITE_SUPABASE_URL"] as string | undefined)
      : undefined) ?? "";
  const cleaned = supabaseUrl.replace(/\/+$/, "");
  return cleaned ? `${cleaned}/functions/v1` : "/functions/v1";
}

export function buildCurlCommand(
  endpoint: ApiEndpointSpec,
  queryValues: Record<string, string>,
  bodyText: string,
  baseUrl = getEdgeFunctionsBaseUrl(),
): string {
  const params = new URLSearchParams();
  for (const param of endpoint.queryParams ?? []) {
    const val = (queryValues[param.name] ?? "").trim();
    if (val) params.set(param.name, val);
  }
  const qs = params.toString();
  const targetUrl =
    endpoint.kind === "server-function"
      ? endpoint.path
      : `${baseUrl}/${endpoint.functionName}${qs ? `?${qs}` : ""}`;

  const lines = [`curl -X ${endpoint.method} "${targetUrl}"`];
  if (endpoint.auth !== "public") {
    lines.push(`  -H "Authorization: Bearer <YOUR_SUPABASE_JWT>"`);
  }
  lines.push(`  -H "apikey: <YOUR_SUPABASE_PUBLISHABLE_KEY>"`);
  if (endpoint.mfaNote) {
    lines.push(`  -H "x-camflea-mfa-token: <OPTIONAL_MFA_TOKEN>"`);
  }

  if (endpoint.method === "POST") {
    const compactBody = (() => {
      try {
        return JSON.stringify(JSON.parse(bodyText));
      } catch {
        return bodyText.trim() || "{}";
      }
    })();

    if (endpoint.contentType === "multipart/form-data") {
      lines.push(`  -H "Content-Type: multipart/form-data"`);
      try {
        const parsed = JSON.parse(compactBody) as Record<string, unknown>;
        for (const [k, v] of Object.entries(parsed)) {
          if (v !== undefined && v !== null) {
            lines.push(`  -F "${k}=${String(v)}"`);
          }
        }
      } catch {
        lines.push(`  -F "payload=..."`);
      }
    } else {
      lines.push(`  -H "Content-Type: application/json"`);
      lines.push(`  -d '${compactBody.replace(/'/g, "'\\''")}'`);
    }
  }

  return lines.join(" \\\n");
}

export async function executeApiEndpoint(
  endpoint: ApiEndpointSpec,
  queryValues: Record<string, string>,
  bodyText: string,
): Promise<ApiExecutionResult> {
  const start = typeof performance !== "undefined" ? performance.now() : Date.now();
  const elapsed = () =>
    Math.max(1, Math.round((typeof performance !== "undefined" ? performance.now() : Date.now()) - start));

  if (endpoint.kind === "server-function") {
    return {
      ok: false,
      durationMs: elapsed(),
      errorMessage:
        "TanStack Start server functions are invoked via internal RPC rather than the Supabase Edge Functions gateway.",
    };
  }

  const searchParams: Record<string, string> = {};
  for (const param of endpoint.queryParams ?? []) {
    const val = (queryValues[param.name] ?? "").trim();
    if (val) searchParams[param.name] = val;
  }

  let parsedBody: Record<string, unknown> | FormData | undefined;
  if (endpoint.method === "POST") {
    let rawJson: unknown = {};
    if (bodyText.trim()) {
      try {
        rawJson = JSON.parse(bodyText);
      } catch {
        return {
          ok: false,
          durationMs: elapsed(),
          errorMessage: "Request body must be valid JSON before executing.",
        };
      }
    }

    if (!rawJson || typeof rawJson !== "object" || Array.isArray(rawJson)) {
      return {
        ok: false,
        durationMs: elapsed(),
        errorMessage: "Request body must be a JSON object.",
      };
    }

    if (endpoint.contentType === "multipart/form-data") {
      const form = new FormData();
      for (const [key, value] of Object.entries(rawJson as Record<string, unknown>)) {
        if (value !== null && value !== undefined) {
          form.set(key, String(value));
        }
      }
      parsedBody = form;
    } else {
      parsedBody = rawJson as Record<string, unknown>;
    }
  }

  try {
    const data = await invokeFunction<unknown>(endpoint.functionName, {
      method: endpoint.method,
      ...(Object.keys(searchParams).length ? { searchParams } : {}),
      ...(parsedBody !== undefined ? { body: parsedBody } : {}),
    });

    return {
      ok: true,
      status: endpoint.responses[0]?.status ?? 200,
      durationMs: elapsed(),
      data,
    };
  } catch (error) {
    return {
      ok: false,
      durationMs: elapsed(),
      errorMessage: error instanceof Error ? error.message : "Request failed.",
    };
  }
}
