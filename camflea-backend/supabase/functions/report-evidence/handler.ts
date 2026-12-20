import {
  ApiError,
  type AuthContext,
  getAuthContext,
  requireStaff,
  unwrap,
} from "../_shared/client.ts";
import { createEndpoint } from "../_shared/endpoint.ts";

export type ReportEvidenceDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
};

const defaultDeps: ReportEvidenceDeps = { getAuthContext };
const uuidPattern = /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const prefix = "report-photo/";

export function createReportEvidenceHandler(
  deps: ReportEvidenceDeps = defaultDeps,
) {
  return createEndpoint(["GET"], "report-evidence", async (req) => {
    const ctx = await deps.getAuthContext(req);
    await requireStaff(ctx);

    const reportId = new URL(req.url).searchParams.get("reportId") ?? "";
    if (!uuidPattern.test(reportId)) throw new ApiError("Invalid report.");

    const report = unwrap(
      await ctx.db
        .from("marketplace_reports")
        .select("attachments")
        .eq("id", reportId)
        .maybeSingle(),
    );
    if (!report) throw new ApiError("Report not found.", 404);

    const paths = [
      ...new Set(
        (report.attachments ?? [])
          .filter(
            (path: unknown): path is string =>
              typeof path === "string" && path.startsWith(prefix),
          )
          .map((path: string) => path.slice(prefix.length)),
      ),
    ];
    const urls: { path: string; url: string }[] = [];
    for (let index = 0; index < paths.length; index += 100) {
      const batch = paths.slice(index, index + 100);
      const { data, error } = await ctx.db.storage
        .from("report-photo")
        .createSignedUrls(batch, 600);
      if (error) throw new ApiError(error.message);
      for (const file of data ?? []) {
        if (file.path && file.signedUrl)
          urls.push({ path: prefix + file.path, url: file.signedUrl });
      }
    }
    return { urls };
  });
}
