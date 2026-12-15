import {
  ApiError,
  type AuthContext,
  getAuthContext,
  requireStaff,
  unwrap,
} from "../_shared/client.ts";
import { createEndpoint } from "../_shared/endpoint.ts";
import { parseJsonBody, REPORT_PROJECTION, str } from "../_shared/validation.ts";

export type StaffReportsDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
};

const defaultDeps: StaffReportsDeps = { getAuthContext };

export function createStaffReportsHandler(deps: StaffReportsDeps = defaultDeps) {
  return createEndpoint(["GET", "POST"], "staff-reports", async (req) => {
    const ctx = await deps.getAuthContext(req);
    const url = new URL(req.url);

    if (req.method === "GET") {
      try {
        await requireStaff(ctx);
      } catch (error) {
        if (error instanceof ApiError && error.status === 403) {
          return { allowed: false, reports: [] };
        }
        throw error;
      }

      const status = url.searchParams.get("status") ?? "all";
      if (!( ["all", "open", "reviewed", "dismissed"] as string[]).includes(status)) {
        throw new ApiError("Invalid report status.");
      }
      const pageValue = Number(url.searchParams.get("page") ?? "0");
      if (!Number.isInteger(pageValue) || pageValue < 0 || pageValue > 100) {
        throw new ApiError("Invalid report page.");
      }
      let query = ctx.db
        .from("marketplace_reports")
        .select(REPORT_PROJECTION)
        .order("created_at", { ascending: false });
      if (status !== "all") query = query.eq("status", status);
      const reports = unwrap(await query.range(pageValue * 25, pageValue * 25 + 24)) ?? [];
      return { allowed: true, reports };
    }

    await requireStaff(ctx);
    const body = await parseJsonBody(req);
    const nextStatus = body.status == null ? "reviewed" : str(body, "status", 20);
    if (!( ["open", "reviewed", "dismissed"] as string[]).includes(nextStatus)) {
      throw new ApiError("Invalid report status.");
    }
    unwrap(
      await ctx.db.rpc("marketplace_review_report", {
        _report_id: str(body, "id", 64),
        _status: nextStatus,
      }),
    );
    return { ok: true };
  });
}
