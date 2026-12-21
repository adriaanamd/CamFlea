import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { ApiError, unwrap } from "./client.ts";
import { PROFILE_PROJECTION } from "./projections.ts";

export {
  LISTING_BUCKET,
  LISTING_PROJECTION,
  MESSAGE_PHOTOS_BUCKET,
  MESSAGE_PROJECTION,
  NOTIFICATION_PROJECTION,
  PROFILE_PROJECTION,
  PUBLIC_PROFILE_PROJECTION,
  REPORT_PHOTO_BUCKET,
  REPORT_PROJECTION,
  TRANSACTION_PROJECTION,
} from "./projections.ts";

export { isUuid, parsePositiveFutureIsoDate, requireUuid, UUID_PATTERN } from "./media.ts";

export type Body = Record<string, unknown>;

export async function parseJsonBody(req: Request): Promise<Body> {
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new ApiError("Invalid request payload.");
  }
  return body as Body;
}

export function str(body: Body, key: string, max = 4000): string {
  const value = body[key];
  if (typeof value !== "string" || !value.trim() || value.length > max) {
    throw new ApiError(`Invalid ${key}.`);
  }
  return value.trim();
}

export function optStr(body: Body, key: string, max = 4000): string | null {
  return body[key] == null || body[key] === "" ? null : str(body, key, max);
}

export function strList(body: Body, key: string, maxItems = 100): string[] {
  const value = body[key];
  if (
    !Array.isArray(value) ||
    value.length > maxItems ||
    value.some((v) => typeof v !== "string")
  ) {
    throw new ApiError(`Invalid ${key}.`);
  }
  return value as string[];
}

export function num(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? value
    : null;
}

export function uuidField(body: Body, key: string): string {
  const value = str(body, key, 64);
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
      .test(value)
  ) {
    throw new ApiError(`Invalid ${key}.`);
  }
  return value;
}

export function boolField(body: Body, key: string): boolean {
  if (typeof body[key] !== "boolean") throw new ApiError(`Invalid ${key}.`);
  return body[key] as boolean;
}

export function parseCsvIds(raw: string | null, maxItems = 100): string[] {
  return (raw ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean)
    .slice(0, maxItems);
}

export async function profilesByIds<T = Record<string, unknown>>(
  db: SupabaseClient,
  ids: string[],
  projection = PROFILE_PROJECTION,
): Promise<T[]> {
  if (!ids.length) return [];
  const data = unwrap(
    await db.from("student_profiles").select(projection).in("user_id", ids),
  );
  return (data ?? []) as T[];
}
