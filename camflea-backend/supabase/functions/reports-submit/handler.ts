import { ApiError, type AuthContext, getAuthContext, requireUser, unwrap } from "../_shared/client.ts";
import { createEndpoint } from "../_shared/endpoint.ts";
import { parseJsonBody, str } from "../_shared/validation.ts";

export type ReportsSubmitDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
};

const defaultDeps: ReportsSubmitDeps = { getAuthContext };
const reportReasons = new Set([
  "Duplicate",
  "Prohibited item",
  "Misleading listing",
  "Scam or fraud concern",
  "Harassment or unsafe behavior",
  "Other",
]);

export function createReportsSubmitHandler(deps: ReportsSubmitDeps = defaultDeps) {
  return createEndpoint(["POST"], "reports-submit", async (req) => {
    const ctx = await deps.getAuthContext(req);
    const user = requireUser(ctx);

    const isMultipart = req.headers.get("content-type")?.toLowerCase().includes("multipart/form-data");
    const contentLength = Number(req.headers.get("content-length") ?? "0");
    if (isMultipart && Number.isFinite(contentLength) && contentLength > 27_000_000) {
      throw new ApiError("Report uploads must contain no more than five images up to 5 MB each.");
    }
    const form = isMultipart ? await req.formData() : null;
    const body = form
      ? Object.fromEntries([...form.entries()].filter(([key]) => key !== "files"))
      : await parseJsonBody(req);
    const listingId = str(body, "listingId", 64);
    const reportedUserId = str(body, "reportedUserId", 64);
    const reason = str(body, "reason", 160);
    const details = typeof body.details === "string" ? body.details.trim().slice(0, 1000) : null;
    if (!reportReasons.has(reason)) throw new ApiError("Choose a valid report reason.");

    if (reportedUserId === user.id) {
      throw new ApiError("You cannot report your own account.");
    }

    const listing = unwrap(
      await ctx.db
        .from("marketplace_listings")
        .select("seller_id")
        .eq("id", listingId)
        .maybeSingle(),
    );
    if (!listing || listing.seller_id !== reportedUserId) {
      throw new ApiError("The report target is no longer available.");
    }

    const files = form
      ? form
          .getAll("files")
          .filter((value): value is File => value instanceof File && value.size > 0)
      : [];
    if (files.length > 5) throw new ApiError("You can attach up to five images.");

    const uploadedPaths: string[] = [];
    const attachments: string[] = [];
    try {
      for (const file of files) {
        const kind = await imageKind(file);
        if (!kind || file.size > 5 * 1024 * 1024) {
          throw new ApiError("Choose JPEG, PNG, or WebP images under 5 MB each.");
        }
        const path = `${user.id}/${crypto.randomUUID()}.${kind}`;
        unwrap(
          await ctx.db.storage.from("report-photo").upload(path, file, {
            contentType: file.type,
            upsert: false,
          }),
        );
        uploadedPaths.push(path);
        attachments.push(`report-photo/${path}`);
      }

      unwrap(
        await ctx.db.from("marketplace_reports").insert({
          reporter_id: user.id,
          listing_id: listingId,
          reported_user_id: reportedUserId,
          reason,
          details,
          attachments,
        }),
      );
    } catch (error) {
      if (uploadedPaths.length) {
        await ctx.db.storage.from("report-photo").remove(uploadedPaths);
      }
      throw error;
    }
    return { ok: true };
  });
}

async function imageKind(file: File): Promise<"jpg" | "png" | "webp" | null> {
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const png = bytes.length >= 8 && bytes.slice(0, 8).every((byte, index) => byte === [137, 80, 78, 71, 13, 10, 26, 10][index]);
  const webp = bytes.length >= 12 && new TextDecoder().decode(bytes.slice(0, 4)) === "RIFF" && new TextDecoder().decode(bytes.slice(8, 12)) === "WEBP";
  if (jpeg && file.type === "image/jpeg") return "jpg";
  if (png && file.type === "image/png") return "png";
  if (webp && file.type === "image/webp") return "webp";
  return null;
}
