import { assertEqual, assertTrue } from "../_testing/assertions.ts";
import { ApiError, corsHeaders, createEndpoint, errorResponse, jsonResponse } from "./http.ts";

Deno.test("jsonResponse and errorResponse apply CORS and security headers", async () => {
  const res = jsonResponse({ ok: true }, 201);
  assertEqual(res.status, 201);
  assertEqual(res.headers.get("Content-Type"), "application/json");
  assertEqual(res.headers.get("Cache-Control"), "no-store");
  assertEqual(res.headers.get("X-Content-Type-Options"), "nosniff");
  assertEqual(
    res.headers.get("Access-Control-Allow-Origin"),
    corsHeaders["Access-Control-Allow-Origin"],
  );

  const errRes = errorResponse("Bad input.", 422);
  assertEqual(errRes.status, 422);
  assertEqual((await errRes.json()).error, "Bad input.");
});

Deno.test("createEndpoint handles OPTIONS preflight and rejects disallowed methods with 405", async () => {
  const endpoint = createEndpoint(["POST"], "demo", () => Promise.resolve({ ok: true }));

  const preflight = await endpoint(new Request("https://camflea.test/demo", { method: "OPTIONS" }));
  assertEqual(preflight.status, 200);
  assertEqual(await preflight.text(), "ok");

  const disallowed = await endpoint(new Request("https://camflea.test/demo", { method: "GET" }));
  assertEqual(disallowed.status, 405);
  assertEqual((await disallowed.json()).error, "Method not allowed.");
});

Deno.test("createEndpoint maps ApiError status and hides unexpected error details", async () => {
  const logs: string[] = [];
  const apiErrEndpoint = createEndpoint(["GET"], "demo", () => {
    throw new ApiError("Forbidden action.", 403);
  });
  const forbidden = await apiErrEndpoint(new Request("https://camflea.test/demo"));
  assertEqual(forbidden.status, 403);
  assertEqual((await forbidden.json()).error, "Forbidden action.");

  const crashEndpoint = createEndpoint(
    ["GET"],
    "demo",
    () => {
      throw Object.assign(new Error("DB password leaked"), { token: "super-secret" });
    },
    { logSink: (line) => logs.push(line) },
  );
  const failed = await crashEndpoint(new Request("https://camflea.test/demo"));
  assertEqual(failed.status, 500);
  assertEqual((await failed.json()).error, "Something went wrong. Please try again.");
  assertEqual(logs.length, 1);
  assertTrue(!logs[0]!.includes("super-secret"), "Must redact secret error properties.");
});
