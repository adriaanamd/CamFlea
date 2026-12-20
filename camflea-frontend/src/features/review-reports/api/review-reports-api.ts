import { invokeFunction } from "@/shared/api/transport";

export function reviewReport(
  id: string,
  status: "open" | "reviewed" | "dismissed" = "reviewed",
): Promise<{ ok: true }> {
  return invokeFunction<{ ok: true }>("staff-reports", {
    method: "POST",
    body: { id, status },
  });
}
