export type SerializedError = {
  name: string;
  message: string;
};

type LogSink = (line: string) => void;

const REDACTED_KEY_PATTERN =
  /authorization|apikey|api_?key|cookie|password|secret|token|otp|code$/i;

function sanitizeValue(value: unknown, depth = 0): unknown {
  if (depth > 4 || value === null || value === undefined) return value;
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return value;
  }
  if (Array.isArray(value)) {
    return value.slice(0, 20).map((item) => sanitizeValue(item, depth + 1));
  }
  if (value instanceof Error) return serializeError(value);
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      out[key] = REDACTED_KEY_PATTERN.test(key) ? "[redacted]" : sanitizeValue(entry, depth + 1);
    }
    return out;
  }
  return String(value);
}

/** Extracts only safe error name and message without exposing secret fields or stacks. */
export function serializeError(error: unknown): SerializedError {
  if (error instanceof Error) {
    return { name: error.name || "Error", message: error.message || "Unexpected error" };
  }
  if (typeof error === "string") {
    return { name: "Error", message: error };
  }
  if (
    error && typeof error === "object" &&
    typeof (error as { message?: unknown }).message === "string"
  ) {
    return { name: "Error", message: (error as { message: string }).message };
  }
  return { name: "Error", message: "Unknown error" };
}

export function logError(
  scope: string,
  error: unknown,
  meta?: Record<string, unknown>,
  sink: LogSink = console.error,
): void {
  const payload = {
    level: "error",
    scope,
    error: serializeError(error),
    ...(meta ? { meta: sanitizeValue(meta) } : {}),
  };
  sink(JSON.stringify(payload));
}

export function logWarn(
  scope: string,
  message: string,
  meta?: Record<string, unknown>,
  sink: LogSink = console.warn,
): void {
  const payload = {
    level: "warn",
    scope,
    message,
    ...(meta ? { meta: sanitizeValue(meta) } : {}),
  };
  sink(JSON.stringify(payload));
}
