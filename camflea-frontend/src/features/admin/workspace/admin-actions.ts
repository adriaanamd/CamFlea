import { z } from "zod";

import { camfleaApi } from "@/lib/camflea-api";
import {
  buildAdminAnalytics,
  type AdminAnalytics,
  type AdminListing,
  type AdminReport,
  type AdminTransaction,
  type AdminUser,
} from "@/features/admin/workspace/admin-dashboard-data";

const userId = z.string().uuid();
const reason = z.string().trim().max(500).optional();
const restrictionExpiresAt = z.string().datetime({ offset: true }).nullable().optional();

export const adminUserActionInputSchema = z.object({ userId, reason });
export const adminAccountStatusInputSchema = z
  .object({
    userId,
    status: z.enum(["active", "restricted", "banned"]),
    reason,
    restrictionExpiresAt,
  })
  .superRefine((value, context) => {
    if (value.status !== "restricted" && value.restrictionExpiresAt) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["restrictionExpiresAt"],
        message: "Only restricted accounts can have an expiration.",
      });
    }
    if (
      value.status === "restricted" &&
      value.restrictionExpiresAt &&
      new Date(value.restrictionExpiresAt) <= new Date()
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["restrictionExpiresAt"],
        message: "Restriction expiration must be in the future.",
      });
    }
  });
export const adminListingFlagsInputSchema = z.object({
  listingId: userId,
  isPinned: z.boolean(),
  isVerified: z.boolean(),
});
export const adminListingDeleteInputSchema = z.object({ listingId: userId, reason });

export type AdminWorkspaceData = {
  users: AdminUser[];
  listings: AdminListing[];
  transactions: AdminTransaction[];
  reports: AdminReport[];
  analytics: AdminAnalytics;
};

export async function loadAdminWorkspace(): Promise<AdminWorkspaceData> {
  const data = await camfleaApi.adminWorkspace();
  const users = data.users as AdminUser[];
  const listings = data.listings as AdminListing[];
  const transactions = data.transactions as AdminTransaction[];
  const reports = data.reports as AdminReport[];
  return {
    users,
    listings,
    transactions,
    reports,
    analytics: buildAdminAnalytics(users, listings, transactions, reports),
  };
}

export async function adminWarnUser(input: z.infer<typeof adminUserActionInputSchema>) {
  const result = await camfleaApi.adminAction({
    action: "warn",
    userId: input.userId,
    ...(input.reason == null ? {} : { reason: input.reason }),
  });
  return { warningCount: result.warningCount ?? 0 };
}

export async function adminSetAccountStatus(
  input: z.infer<typeof adminAccountStatusInputSchema>,
) {
  await camfleaApi.adminAction({
    action: "account-status",
    userId: input.userId,
    status: input.status,
    ...(input.reason == null ? {} : { reason: input.reason }),
    restrictionExpiresAt: input.restrictionExpiresAt ?? null,
  });
  return { success: true };
}

export async function adminSetListingFlags(
  input: z.infer<typeof adminListingFlagsInputSchema>,
) {
  await camfleaApi.adminAction({
    action: "listing-flags",
    listingId: input.listingId,
    isPinned: input.isPinned,
    isVerified: input.isVerified,
  });
  return { success: true };
}

export async function adminDeleteListing(
  input: z.infer<typeof adminListingDeleteInputSchema>,
) {
  await camfleaApi.adminAction({
    action: "delete-listing",
    listingId: input.listingId,
    ...(input.reason == null ? {} : { reason: input.reason }),
  });
  return { success: true };
}
