import { type AuthContext, getAuthContext } from "../_shared/security.ts";
import { createEndpoint } from "../_shared/http.ts";
import { getReportEvidenceUrls } from "../_domains/moderation/service.ts";

export type ReportEvidenceDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
};

const defaultDeps: ReportEvidenceDeps = { getAuthContext };

export function createReportEvidenceHandler(deps: ReportEvidenceDeps = defaultDeps) {
  return createEndpoint(["GET"], "report-evidence", async (req) => {
    const ctx = await deps.getAuthContext(req);
    const reportId = new URL(req.url).searchParams.get("reportId");
    return await getReportEvidenceUrls(ctx, reportId);
  });
}
