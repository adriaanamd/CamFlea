import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { ApiError, unwrap } from "./client.ts";

export const LISTING_BUCKET = "camflea-listings";

export const PROFILE_PROJECTION =
  "user_id,first_name,last_name,school,program,year_level,profile_image,bio,is_banned,created_at,updated_at";

export const LISTING_PROJECTION =
  "id,title,description,category,condition,meeting_place,price_type,price,price_min,price_max,photos,seller_id,status,is_pinned,is_verified,created_at,updated_at";

export const TRANSACTION_PROJECTION =
  "id,buyer_id,seller_id,listing_id,status,cancellation_reason,listing_title_snapshot,price_type_snapshot,price_snapshot,price_min_snapshot,price_max_snapshot,created_at,updated_at";

export const NOTIFICATION_PROJECTION =
  "id,recipient_id,sender_id,listing_id,kind,content,is_read,created_at,updated_at";

export const MESSAGE_PROJECTION =
  "id,listing_id,sender_id,recipient_id,body,attachments,is_read,created_at,updated_at";

export const REPORT_PROJECTION =
  "id,reporter_id,listing_id,reported_user_id,reason,details,attachments,status,created_at,updated_at";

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
