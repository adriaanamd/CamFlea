import { type AuthContext, getAuthContext } from "../_shared/security.ts";
import { ApiError, createEndpoint } from "../_shared/http.ts";
import { parseJsonBody } from "../_shared/validation.ts";
import { submitReport } from "../_domains/moderation/service.ts";

export type ReportsSubmitDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
};

const defaultDeps: ReportsSubmitDeps = { getAuthContext };

export function createReportsSubmitHandler(deps: ReportsSubmitDeps = defaultDeps) {
  return createEndpoint(["POST"], "reports-submit", async (req) => {
    const ctx = await deps.getAuthContext(req);
    const isMultipart = req.headers.get("content-type")?.toLowerCase().includes(
      "multipart/form-data",
    );
    const contentLength = Number(req.headers.get("content-length") ?? "0");
    if (isMultipart && Number.isFinite(contentLength) && contentLength > 27_000_000) {
      throw new ApiError("Report uploads must contain no more than five images up to 5 MB each.");
    }
    const form = isMultipart ? await req.formData() : null;
    const body = form
      ? Object.fromEntries([...form.entries()].filter(([key]) => key !== "files"))
      : await parseJsonBody(req);
    const files = form
      ? form.getAll("files").filter((value): value is File =>
        value instanceof File && value.size > 0
      )
      : [];
    return await submitReport(ctx, body, files);
  });
}
