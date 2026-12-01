import {
  ApiError,
  type AuthContext,
  getAuthContext,
  requireStaff,
  unwrap,
} from "../_shared/client.ts";
import { createEndpoint } from "../_shared/endpoint.ts";
import { parseJsonBody, str } from "../_shared/validation.ts";

export type StaffReportsDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
};

const defaultDeps: StaffReportsDeps = { getAuthContext };

export function createStaffReportsHandler(deps: StaffReportsDeps = defaultDeps) {
  return createEndpoint(["GET", "POST"], "staff-reports", async (req) => {
    const ctx = await deps.getAuthContext(req);

    if (req.method === "GET") {
      try {
        await requireStaff(ctx);
      } catch (error) {
        if (error instanceof ApiError && error.status === 403) {
          return { allowed: false, reports: [] };
        }
        throw error;
      }

      const reports =
        unwrap(
          await ctx.db
            .from("marketplace_reports")
            .select("*")
            .order("created_at", { ascending: false })
            .limit(100),
        ) ?? [];
      return { allowed: true, reports };
    }

    await requireStaff(ctx);
    const body = await parseJsonBody(req);
    unwrap(
      await ctx.db
        .from("marketplace_reports")
        .update({ status: "reviewed" })
        .eq("id", str(body, "id", 64)),
    );
    return { ok: true };
  });
}
