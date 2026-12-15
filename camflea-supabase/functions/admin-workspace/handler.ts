import {
  ApiError,
  type AuthContext,
  getAuthContext,
  requireAdmin,
  unwrap,
} from "../_shared/client.ts";
import { createEndpoint } from "../_shared/endpoint.ts";
import { optStr, parseJsonBody, str } from "../_shared/validation.ts";

export type AdminWorkspaceDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
};

const defaultDeps: AdminWorkspaceDeps = { getAuthContext };
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const listingProjection =
  "id,title,description,category,condition,price_type,price,price_min,price_max,photos,meeting_place,status,is_pinned,is_verified,seller_id,created_at,updated_at";
const transactionProjection =
  "id,buyer_id,seller_id,listing_id,status,cancellation_reason,listing_title_snapshot,price_type_snapshot,price_snapshot,price_min_snapshot,price_max_snapshot,created_at,updated_at";
const reportProjection =
  "id,reporter_id,listing_id,reported_user_id,reason,details,attachments,status,created_at,updated_at";

function uuid(body: Record<string, unknown>, key: string) {
  const value = str(body, key, 64);
  if (!UUID_PATTERN.test(value)) throw new ApiError(`Invalid ${key}.`);
  return value;
}

function bool(body: Record<string, unknown>, key: string) {
  if (typeof body[key] !== "boolean") throw new ApiError(`Invalid ${key}.`);
  return body[key] as boolean;
}

function status(body: Record<string, unknown>) {
  const value = str(body, "status", 20);
  if (!(["active", "restricted", "banned"] as string[]).includes(value)) {
    throw new ApiError("Invalid account status.");
  }
  return value;
}

export function createAdminWorkspaceHandler(deps: AdminWorkspaceDeps = defaultDeps) {
  return createEndpoint(["GET", "POST"], "admin-workspace", async (req) => {
    const ctx = await deps.getAuthContext(req);
    await requireAdmin(ctx);

    if (req.method === "GET") {
      const [usersResult, listingsResult, transactionsResult, reportsResult] = await Promise.all([
        ctx.db.rpc("admin_list_student_profiles"),
        ctx.db
          .from("marketplace_listings")
          .select(listingProjection)
          .order("created_at", { ascending: false }),
        ctx.db
          .from("marketplace_transactions")
          .select(transactionProjection)
          .order("created_at", { ascending: false }),
        ctx.db
          .from("marketplace_reports")
          .select(reportProjection)
          .order("created_at", { ascending: false }),
      ]);
      return {
        users: unwrap(usersResult) ?? [],
        listings: unwrap(listingsResult) ?? [],
        transactions: unwrap(transactionsResult) ?? [],
        reports: unwrap(reportsResult) ?? [],
      };
    }

    const body = await parseJsonBody(req);
    const action = str(body, "action", 32);
    if (action === "warn") {
      const warningCount = unwrap(
        await ctx.db.rpc("admin_warn_user", {
          _user_id: uuid(body, "userId"),
          ...(body.reason == null ? {} : { _reason: optStr(body, "reason", 500) }),
        }),
      );
      return { success: true, warningCount };
    }
    if (action === "account-status") {
      const accountStatus = status(body);
      const expires = body.restrictionExpiresAt;
      if (expires !== null && expires !== undefined && typeof expires !== "string") {
        throw new ApiError("Invalid restriction expiration.");
      }
      if (accountStatus !== "restricted" && expires) {
        throw new ApiError("Only restricted accounts can have an expiration.");
      }
      if (expires && new Date(expires).getTime() <= Date.now()) {
        throw new ApiError("Restriction expiration must be in the future.");
      }
      unwrap(
        await ctx.db.rpc("admin_set_account_status", {
          _user_id: uuid(body, "userId"),
          _status: accountStatus,
          ...(body.reason == null ? {} : { _reason: optStr(body, "reason", 500) }),
          _restriction_expires_at: expires ?? null,
        }),
      );
      return { success: true };
    }
    if (action === "listing-flags") {
      unwrap(
        await ctx.db.rpc("admin_set_listing_flags", {
          _listing_id: uuid(body, "listingId"),
          _is_pinned: bool(body, "isPinned"),
          _is_verified: bool(body, "isVerified"),
        }),
      );
      return { success: true };
    }
    if (action === "delete-listing") {
      unwrap(
        await ctx.db.rpc("admin_delete_listing", {
          _listing_id: uuid(body, "listingId"),
          ...(body.reason == null ? {} : { _reason: optStr(body, "reason", 500) }),
        }),
      );
      return { success: true };
    }
    throw new ApiError("Invalid administrator action.");
  });
}
