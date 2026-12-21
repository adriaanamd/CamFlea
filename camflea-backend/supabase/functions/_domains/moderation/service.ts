import { ApiError } from "../../_shared/http.ts";
import {
  detectImageExtension,
  MAX_IMAGE_BYTES,
  parsePositiveFutureIsoDate,
  requireUuid,
} from "../../_shared/media.ts";
import { REPORT_PHOTO_BUCKET } from "../../_shared/projections.ts";
import {
  type AuthContext,
  requireAdmin,
  requireStaff,
  requireUser,
  unwrap,
} from "../../_shared/security.ts";
import { type Body, boolField, optStr, str, uuidField } from "../../_shared/validation.ts";
import {
  fetchAdminWorkspaceRecords,
  fetchReportAttachments,
  fetchStaffReportsPage,
  findListingSeller,
  insertMarketplaceReport,
  removeReportEvidenceSafely,
  signReportEvidencePaths,
  uploadReportEvidence,
} from "./repository.ts";

const REPORT_REASONS = new Set([
  "Duplicate",
  "Prohibited item",
  "Misleading listing",
  "Scam or fraud concern",
  "Harassment or unsafe behavior",
  "Other",
]);

function accountStatusField(body: Body): string {
  const value = str(body, "status", 20);
  if (!["active", "restricted", "banned"].includes(value)) {
    throw new ApiError("Invalid account status.");
  }
  return value;
}

export async function getAdminWorkspaceData(ctx: AuthContext) {
  await requireAdmin(ctx);
  return await fetchAdminWorkspaceRecords(ctx.db);
}

export async function performAdminAction(ctx: AuthContext, body: Body) {
  await requireAdmin(ctx);
  const action = str(body, "action", 32);

  if (action === "warn") {
    const warningCount = unwrap(
      await ctx.db.rpc("admin_warn_user", {
        _user_id: uuidField(body, "userId"),
        ...(body.reason == null ? {} : { _reason: optStr(body, "reason", 500) }),
      }),
    );
    return { success: true, warningCount };
  }

  if (action === "account-status") {
    const accountStatus = accountStatusField(body);
    const expires = body.restrictionExpiresAt;
    if (expires !== null && expires !== undefined && typeof expires !== "string") {
      throw new ApiError("Invalid restriction expiration.");
    }
    if (accountStatus !== "restricted" && expires) {
      throw new ApiError("Only restricted accounts can have an expiration.");
    }
    if (expires) {
      parsePositiveFutureIsoDate(expires);
    }
    unwrap(
      await ctx.db.rpc("admin_set_account_status", {
        _user_id: uuidField(body, "userId"),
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
        _listing_id: uuidField(body, "listingId"),
        _is_pinned: boolField(body, "isPinned"),
        _is_verified: boolField(body, "isVerified"),
      }),
    );
    return { success: true };
  }

  if (action === "delete-listing") {
    unwrap(
      await ctx.db.rpc("admin_delete_listing", {
        _listing_id: uuidField(body, "listingId"),
        ...(body.reason == null ? {} : { _reason: optStr(body, "reason", 500) }),
      }),
    );
    return { success: true };
  }

  throw new ApiError("Invalid administrator action.");
}

export async function listStaffReports(ctx: AuthContext, params: URLSearchParams) {
  try {
    await requireStaff(ctx);
  } catch (error) {
    if (error instanceof ApiError && error.status === 403) {
      return { allowed: false, reports: [] };
    }
    throw error;
  }

  const status = params.get("status") ?? "all";
  if (!["all", "open", "reviewed", "dismissed"].includes(status)) {
    throw new ApiError("Invalid report status.");
  }
  const pageValue = Number(params.get("page") ?? "0");
  if (!Number.isInteger(pageValue) || pageValue < 0 || pageValue > 100) {
    throw new ApiError("Invalid report page.");
  }
  const reports = await fetchStaffReportsPage(ctx.db, status, pageValue);
  return { allowed: true, reports };
}

export async function reviewStaffReport(ctx: AuthContext, body: Body): Promise<{ ok: true }> {
  await requireStaff(ctx);
  const nextStatus = body.status == null ? "reviewed" : str(body, "status", 20);
  if (!["open", "reviewed", "dismissed"].includes(nextStatus)) {
    throw new ApiError("Invalid report status.");
  }
  unwrap(
    await ctx.db.rpc("marketplace_review_report", {
      _report_id: str(body, "id", 64),
      _status: nextStatus,
    }),
  );
  return { ok: true };
}

export async function getReportEvidenceUrls(ctx: AuthContext, rawReportId: string | null) {
  await requireStaff(ctx);
  const reportId = requireUuid(rawReportId ?? "", "report");

  const report = await fetchReportAttachments(ctx.db, reportId);
  if (!report) throw new ApiError("Report not found.", 404);

  const prefix = `${REPORT_PHOTO_BUCKET}/`;
  const uniquePaths = new Set<string>();
  for (const rawPath of report.attachments ?? []) {
    if (typeof rawPath === "string" && rawPath.startsWith(prefix)) {
      uniquePaths.add(rawPath.slice(prefix.length));
    }
  }
  const urls = await signReportEvidencePaths(ctx.db, [...uniquePaths]);
  return { urls };
}

export async function submitReport(
  ctx: AuthContext,
  body: Body,
  files: File[],
  options: { logSink?: (line: string) => void } = {},
): Promise<{ ok: true }> {
  const user = requireUser(ctx);
  const listingId = str(body, "listingId", 64);
  const reportedUserId = str(body, "reportedUserId", 64);
  const reason = str(body, "reason", 160);
  const details = typeof body.details === "string" ? body.details.trim().slice(0, 1000) : null;
  if (!REPORT_REASONS.has(reason)) throw new ApiError("Choose a valid report reason.");
  if (reportedUserId === user.id) {
    throw new ApiError("You cannot report your own account.");
  }

  const listing = await findListingSeller(ctx.db, listingId);
  if (!listing || listing.seller_id !== reportedUserId) {
    throw new ApiError("The report target is no longer available.");
  }
  if (files.length > 5) throw new ApiError("You can attach up to five images.");

  const uploadedPaths: string[] = [];
  const attachments: string[] = [];
  try {
    for (const file of files) {
      const kind = await detectImageExtension(file);
      if (!kind || file.size > MAX_IMAGE_BYTES) {
        throw new ApiError("Choose JPEG, PNG, or WebP images under 5 MB each.");
      }
      const path = `${user.id}/${crypto.randomUUID()}.${kind}`;
      await uploadReportEvidence(ctx.db, path, file);
      uploadedPaths.push(path);
      attachments.push(`${REPORT_PHOTO_BUCKET}/${path}`);
    }

    await insertMarketplaceReport(ctx.db, {
      reporter_id: user.id,
      listing_id: listingId,
      reported_user_id: reportedUserId,
      reason,
      details,
      attachments,
    });
  } catch (error) {
    await removeReportEvidenceSafely(ctx.db, uploadedPaths, options.logSink);
    throw error;
  }
  return { ok: true };
}
