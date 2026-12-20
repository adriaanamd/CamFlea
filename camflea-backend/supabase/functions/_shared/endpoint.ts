import { ApiError } from "./client.ts";
import { corsHeaders, errorResponse, jsonResponse } from "./cors.ts";

export function createEndpoint(
  methods: ("GET" | "POST")[],
  label: string,
  handler: (req: Request) => Promise<Response | unknown>,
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
      console.error(`${label} failed`, error);
      return errorResponse("Something went wrong. Please try again.", 500);
    }
  };
}
