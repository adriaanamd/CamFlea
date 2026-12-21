import { type AuthContext, getAuthContext } from "../_shared/security.ts";
import { createEndpoint } from "../_shared/http.ts";
import { parseJsonBody } from "../_shared/validation.ts";
import { listStaffReports, reviewStaffReport } from "../_domains/moderation/service.ts";

export type StaffReportsDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
};

const defaultDeps: StaffReportsDeps = { getAuthContext };

export function createStaffReportsHandler(deps: StaffReportsDeps = defaultDeps) {
  return createEndpoint(["GET", "POST"], "staff-reports", async (req) => {
    const ctx = await deps.getAuthContext(req);
    if (req.method === "GET") {
      return await listStaffReports(ctx, new URL(req.url).searchParams);
    }
    const body = await parseJsonBody(req);
    return await reviewStaffReport(ctx, body);
  });
}
