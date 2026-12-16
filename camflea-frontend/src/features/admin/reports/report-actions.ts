import { camfleaApi } from "@/lib/camflea-api";
import type { Tables } from "@/integrations/supabase/types";

export const reportQueuePageSize = 25;

export type ReportQueueFilters = {
  status: "all" | "open" | "reviewed" | "dismissed";
  page: number;
};

export type ReportQueueRecord = Pick<
  Tables<"marketplace_reports">,
  "id" | "reason" | "details" | "status" | "created_at" | "listing_id" | "reported_user_id"
>;

export async function loadAdminReports(filters: ReportQueueFilters): Promise<ReportQueueRecord[]> {
  const result = await camfleaApi.staffReports(filters.status, filters.page);
  if (!result.allowed) throw new Error("Staff access required.");
  return result.reports;
}

export async function reviewAdminReport(input: {
  id: string;
  status: "open" | "reviewed" | "dismissed";
}) {
  await camfleaApi.reviewReport(input.id, input.status);
  return { id: input.id };
}
