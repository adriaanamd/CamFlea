import { invokeFunction } from "@/shared/api/transport";

export function submitFeedback(
  transactionId: string,
  rating: number,
  message: string,
): Promise<{ ok: true }> {
  return invokeFunction<{ ok: true }>("feedback", {
    method: "POST",
    body: { transactionId, rating, message },
  });
}
