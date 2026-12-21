import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import {
  LISTING_PROJECTION,
  MESSAGE_PROJECTION,
  NOTIFICATION_PROJECTION,
  TRANSACTION_PROJECTION,
} from "../../_shared/projections.ts";
import { unwrap } from "../../_shared/security.ts";
import { profilesByIds } from "../../_shared/validation.ts";

export const BOOTSTRAP_LIMITS = {
  listings: 500,
  transactions: 500,
  notifications: 40,
  messages: 200,
  feedback: 500,
} as const;

export type BootstrapListing = { seller_id: string; [key: string]: unknown };
export type BootstrapTransaction = {
  id: string;
  buyer_id: string;
  seller_id: string;
  listing_id: string;
  [key: string]: unknown;
};
export type BootstrapMessage = {
  sender_id: string;
  recipient_id: string;
  [key: string]: unknown;
};
export type BootstrapFeedback = {
  transaction_id: string | null;
  listing_id: string;
};

export async function fetchBootstrapData(db: SupabaseClient, authedUserId: string | null) {
  const listingsQuery = db
    .from("marketplace_listings")
    .select(LISTING_PROJECTION)
    .order("created_at", { ascending: false })
    .limit(BOOTSTRAP_LIMITS.listings);

  const [listingsRes, transactionsRes, notificationsRes, messagesRes, feedbackRes] = await Promise
    .all([
      listingsQuery,
      authedUserId
        ? db
          .from("marketplace_transactions")
          .select(TRANSACTION_PROJECTION)
          .order("created_at", { ascending: false })
          .limit(BOOTSTRAP_LIMITS.transactions)
        : Promise.resolve(null),
      authedUserId
        ? db
          .from("marketplace_notifications")
          .select(NOTIFICATION_PROJECTION)
          .order("created_at", { ascending: false })
          .limit(BOOTSTRAP_LIMITS.notifications)
        : Promise.resolve(null),
      authedUserId
        ? db
          .from("marketplace_messages")
          .select(MESSAGE_PROJECTION)
          .order("created_at", { ascending: true })
          .limit(BOOTSTRAP_LIMITS.messages)
        : Promise.resolve(null),
      authedUserId
        ? db
          .from("marketplace_feedback")
          .select("transaction_id,listing_id")
          .eq("user_id", authedUserId)
          .limit(BOOTSTRAP_LIMITS.feedback)
        : Promise.resolve(null),
    ]);

  return {
    listings: (unwrap(listingsRes) ?? []) as BootstrapListing[],
    transactions: (transactionsRes ? unwrap(transactionsRes) ?? [] : []) as BootstrapTransaction[],
    notifications: (notificationsRes ? unwrap(notificationsRes) ?? [] : []) as unknown[],
    messages: (messagesRes ? unwrap(messagesRes) ?? [] : []) as BootstrapMessage[],
    feedback: (feedbackRes ? unwrap(feedbackRes) ?? [] : []) as BootstrapFeedback[],
  };
}

export async function fetchLinkedProfiles(db: SupabaseClient, ids: string[]) {
  return await profilesByIds<{ user_id: string }>(db, ids);
}
