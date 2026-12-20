import type { TransactionAction } from "@/entities/transaction";
import { invokeFunction } from "@/shared/api/transport";

export function transitionTransaction(
  transactionId: string,
  action: TransactionAction,
  reason?: string,
): Promise<{ ok: true }> {
  return invokeFunction<{ ok: true }>("transactions-transition", {
    method: "POST",
    body: { transactionId, action, ...(reason ? { reason } : {}) },
  });
}
