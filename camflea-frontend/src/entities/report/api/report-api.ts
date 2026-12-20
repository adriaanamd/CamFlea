import { invokeFunction } from "@/shared/api/transport";
import type { Report, ReportStatusFilter } from "../model/report";

export const reportApi = {
  reportEvidence: (reportId: string) =>
    invokeFunction<{ urls: { path: string; url: string }[] }>("report-evidence", {
      searchParams: { reportId },
    }),
  staffReports: (status: ReportStatusFilter = "all", page = 0) =>
    invokeFunction<{ allowed: boolean; reports: Report[] }>("staff-reports", {
      searchParams: { status, page: String(page) },
    }),
};
