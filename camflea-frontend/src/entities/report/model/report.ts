import type { Tables } from "@/shared/api/supabase/types";

export type Report = Tables<"marketplace_reports">;
export type ReportStatusFilter = "all" | "open" | "reviewed" | "dismissed";
