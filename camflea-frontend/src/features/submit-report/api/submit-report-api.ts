import { invokeFunction } from "@/shared/api/transport";

export function submitReport(
  listingId: string,
  reportedUserId: string,
  reason: string,
  details?: string,
  files: File[] = [],
): Promise<{ ok: true }> {
  if (!files.length) {
    return invokeFunction<{ ok: true }>("reports-submit", {
      method: "POST",
      body: { listingId, reportedUserId, reason, ...(details ? { details } : {}) },
    });
  }
  const body = new FormData();
  body.set("listingId", listingId);
  body.set("reportedUserId", reportedUserId);
  body.set("reason", reason);
  if (details) body.set("details", details);
  files.forEach((file) => body.append("files", file, file.name));
  return invokeFunction<{ ok: true }>("reports-submit", { method: "POST", body });
}
