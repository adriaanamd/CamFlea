import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { logWarn } from "../../_shared/logging.ts";
import {
  LISTING_PROJECTION,
  REPORT_PHOTO_BUCKET,
  REPORT_PROJECTION,
  TRANSACTION_PROJECTION,
} from "../../_shared/projections.ts";
import { unwrap } from "../../_shared/security.ts";

export async function fetchAdminWorkspaceRecords(db: SupabaseClient) {
  const [usersResult, listingsResult, transactionsResult, reportsResult] = await Promise.all([
    db.rpc("admin_list_student_profiles"),
    db.from("marketplace_listings").select(LISTING_PROJECTION).order("created_at", {
      ascending: false,
    }),
    db.from("marketplace_transactions").select(TRANSACTION_PROJECTION).order("created_at", {
      ascending: false,
    }),
    db.from("marketplace_reports").select(REPORT_PROJECTION).order("created_at", {
      ascending: false,
    }),
  ]);
  return {
    users: (unwrap(usersResult) ?? []) as unknown[],
    listings: (unwrap(listingsResult) ?? []) as unknown[],
    transactions: (unwrap(transactionsResult) ?? []) as unknown[],
    reports: (unwrap(reportsResult) ?? []) as unknown[],
  };
}

export async function fetchStaffReportsPage(
  db: SupabaseClient,
  status: string,
  page: number,
) {
  let query = db
    .from("marketplace_reports")
    .select(REPORT_PROJECTION)
    .order("created_at", { ascending: false });
  if (status !== "all") query = query.eq("status", status);
  return (unwrap(await query.range(page * 25, page * 25 + 24)) ?? []) as unknown[];
}

export async function fetchReportAttachments(
  db: SupabaseClient,
  reportId: string,
): Promise<{ attachments?: unknown[] | null } | null> {
  return unwrap(
    await db
      .from("marketplace_reports")
      .select("attachments")
      .eq("id", reportId)
      .maybeSingle(),
  ) as { attachments?: unknown[] | null } | null;
}

export async function signReportEvidencePaths(
  db: SupabaseClient,
  paths: string[],
): Promise<{ path: string; url: string }[]> {
  const prefix = `${REPORT_PHOTO_BUCKET}/`;
  const urls: { path: string; url: string }[] = [];
  for (let index = 0; index < paths.length; index += 100) {
    const batch = paths.slice(index, index + 100);
    const data = unwrap(
      await db.storage.from(REPORT_PHOTO_BUCKET).createSignedUrls(batch, 600),
    );
    for (const file of data ?? []) {
      if (file.path && file.signedUrl) {
        urls.push({ path: prefix + file.path, url: file.signedUrl });
      }
    }
  }
  return urls;
}

export async function findListingSeller(db: SupabaseClient, listingId: string) {
  return unwrap(
    await db
      .from("marketplace_listings")
      .select("seller_id")
      .eq("id", listingId)
      .maybeSingle(),
  ) as { seller_id: string } | null;
}

export async function uploadReportEvidence(
  db: SupabaseClient,
  path: string,
  file: File,
): Promise<void> {
  unwrap(
    await db.storage.from(REPORT_PHOTO_BUCKET).upload(path, file, {
      contentType: file.type,
      upsert: false,
    }),
  );
}

export async function removeReportEvidenceSafely(
  db: SupabaseClient,
  paths: string[],
  logSink?: (line: string) => void,
): Promise<void> {
  if (!paths.length) return;
  try {
    const { error } = await db.storage.from(REPORT_PHOTO_BUCKET).remove(paths);
    if (error) {
      logWarn("reports-submit", "evidence cleanup failed", {
        count: paths.length,
        error: error.message,
      }, logSink);
    }
  } catch (error) {
    logWarn("reports-submit", "evidence cleanup threw", {
      count: paths.length,
      error: error instanceof Error ? error.message : String(error),
    }, logSink);
  }
}

export async function insertMarketplaceReport(
  db: SupabaseClient,
  row: {
    reporter_id: string;
    listing_id: string;
    reported_user_id: string;
    reason: string;
    details: string | null;
    attachments: string[];
  },
): Promise<void> {
  unwrap(await db.from("marketplace_reports").insert(row));
}
