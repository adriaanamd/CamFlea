import { logError } from "./logging.ts";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-camflea-mfa-token",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
};

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

export function errorResponse(message: string, status = 400): Response {
  return jsonResponse({ error: message }, status);
}

export type EndpointOptions = {
  logSink?: (line: string) => void;
};

export function createEndpoint(
  methods: ("GET" | "POST")[],
  label: string,
  handler: (req: Request) => Promise<Response | unknown>,
  options: EndpointOptions = {},
) {
  return async (req: Request): Promise<Response> => {
    if (req.method === "OPTIONS") {
      return new Response("ok", { headers: corsHeaders });
    }
    if (!methods.includes(req.method as "GET" | "POST")) {
      return errorResponse("Method not allowed.", 405);
    }

    try {
      const result = await handler(req);
      return result instanceof Response ? result : jsonResponse(result);
    } catch (error) {
      if (error instanceof ApiError) {
        return errorResponse(error.message, error.status);
      }
      logError(label, error, { method: req.method }, options.logSink);
      return errorResponse("Something went wrong. Please try again.", 500);
    }
  };
}
