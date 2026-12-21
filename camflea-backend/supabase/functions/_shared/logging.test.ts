import { assertEqual, assertTrue } from "../_testing/assertions.ts";
import { logError, logWarn, serializeError } from "./logging.ts";

Deno.test("serializeError captures name and message without leaking extra secret properties", () => {
  const err = Object.assign(new Error("boom"), { token: "secret-jwt", code: "123456" });
  const serialized = serializeError(err);
  assertEqual(serialized.name, "Error");
  assertEqual(serialized.message, "boom");
  assertEqual("token" in serialized, false);
  assertEqual("code" in serialized, false);
});

Deno.test("serializeError handles non-Error values safely", () => {
  assertEqual(serializeError("plain failure").message, "plain failure");
  assertEqual(serializeError({ message: "db error" }).message, "db error");
  assertEqual(serializeError(null).message, "Unknown error");
});

Deno.test("logError and logWarn redact sensitive metadata keys", () => {
  const records: string[] = [];
  const sink = (line: string) => records.push(line);

  logError("auth-session", new Error("failed"), {
    userId: "u1",
    authorization: "Bearer secret",
    mfaToken: "tok",
    nested: { password: "pw", ok: true },
  }, sink);
  logWarn("storage-remove-uploads", "cleanup failed", { path: "u1/a.png", apiKey: "k" }, sink);

  assertEqual(records.length, 2);
  const errorPayload = JSON.parse(records[0]!);
  assertEqual(errorPayload.level, "error");
  assertEqual(errorPayload.scope, "auth-session");
  assertEqual(errorPayload.meta.userId, "u1");
  assertEqual(errorPayload.meta.authorization, "[redacted]");
  assertEqual(errorPayload.meta.mfaToken, "[redacted]");
  assertEqual(errorPayload.meta.nested.password, "[redacted]");
  assertEqual(errorPayload.meta.nested.ok, true);
  assertTrue(!records[0]!.includes("Bearer secret"), "Must not leak raw authorization header.");

  const warnPayload = JSON.parse(records[1]!);
  assertEqual(warnPayload.level, "warn");
  assertEqual(warnPayload.meta.apiKey, "[redacted]");
});
