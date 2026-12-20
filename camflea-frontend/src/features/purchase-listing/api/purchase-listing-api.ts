import { invokeFunction } from "@/shared/api/transport";

export function requestPurchase(transactionId: string): Promise<{ ok: true }> {
  return invokeFunction<{ ok: true }>("transactions-request", {
    method: "POST",
    body: { transactionId },
  });
}
