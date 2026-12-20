import type { Listing } from "@/entities/listing";
import type { Report } from "@/entities/report";
import type { Transaction } from "@/entities/transaction";
import { invokeFunction } from "@/shared/api/transport";

export type AdminWorkspaceSnapshot = {
  users: Record<string, unknown>[];
  listings: Listing[];
  transactions: Transaction[];
  reports: Report[];
};

export const adminWorkspaceApi = {
  loadWorkspace: () => invokeFunction<AdminWorkspaceSnapshot>("admin-workspace"),
  performAction: (body: Record<string, unknown>) =>
    invokeFunction<{ success: true; warningCount?: number }>("admin-workspace", {
      method: "POST",
      body,
    }),
};
