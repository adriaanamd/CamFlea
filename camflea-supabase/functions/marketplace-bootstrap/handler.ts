import { type AuthContext, getAuthContext, unwrap } from "../_shared/client.ts";
import { createEndpoint } from "../_shared/endpoint.ts";
import {
  LISTING_PROJECTION,
  MESSAGE_PROJECTION,
  NOTIFICATION_PROJECTION,
  profilesByIds,
  TRANSACTION_PROJECTION,
} from "../_shared/validation.ts";

export type MarketplaceBootstrapDeps = {
  getAuthContext(req: Request): Promise<AuthContext>;
};

const defaultDeps: MarketplaceBootstrapDeps = { getAuthContext };

export function createMarketplaceBootstrapHandler(
  deps: MarketplaceBootstrapDeps = defaultDeps,
) {
  return createEndpoint(["GET"], "marketplace-bootstrap", async (req) => {
    const ctx = await deps.getAuthContext(req);
    const user = ctx.user;
    const listingsQuery = ctx.db
      .from("marketplace_listings")
      .select(LISTING_PROJECTION)
      .order("created_at", { ascending: false });
    const authed = Boolean(user) && !(ctx.mfaRequired && !ctx.mfaVerified);
    // Fire every independent query at once instead of in sequence.
    const [listingsResult, transactions, notifications, messages, feedback] =
      await Promise.all([
        listingsQuery,
        authed
          ? ctx.db
              .from("marketplace_transactions")
              .select(TRANSACTION_PROJECTION)
              .order("created_at", { ascending: false })
          : null,
        authed
          ? ctx.db
              .from("marketplace_notifications")
              .select(NOTIFICATION_PROJECTION)
              .order("created_at", { ascending: false })
              .limit(40)
          : null,
        authed
          ? ctx.db
              .from("marketplace_messages")
              .select(MESSAGE_PROJECTION)
              .order("created_at", { ascending: true })
              .limit(200)
          : null,
        authed
          ? ctx.db
              .from("marketplace_feedback")
              .select("transaction_id,listing_id")
              .eq("user_id", user!.id)
          : null,
      ]);
    const listings = unwrap(listingsResult) ?? [];
    if (!user) {
      return {
        userId: null,
        profile: null,
        profiles: {},
        listings,
        transactions: [],
        notifications: [],
        messages: [],
      };
    }

    if (ctx.mfaRequired && !ctx.mfaVerified) {
      return {
        userId: null,
        profile: null,
        profiles: {},
        listings,
        transactions: [],
        notifications: [],
        messages: [],
      };
    }

    const linked = new Set<string>([user.id]);
    listings.forEach((row: { seller_id: string }) => linked.add(row.seller_id));
    (transactions?.data ?? []).forEach(
      (row: { buyer_id: string; seller_id: string }) => {
        linked.add(row.buyer_id);
        linked.add(row.seller_id);
      },
    );
    (messages?.data ?? []).forEach(
      (row: { sender_id: string; recipient_id: string }) => {
        linked.add(row.sender_id);
        linked.add(row.recipient_id);
      },
    );

    const rows = await profilesByIds<{ user_id: string }>(ctx.db, [...linked]);
    const profiles = Object.fromEntries(rows.map((row) => [row.user_id, row]));

    return {
      userId: user.id,
      profile: profiles[user.id] ?? null,
      profiles,
      listings,
      transactions: (transactions?.data ?? []).map(
        (t: { id: string; listing_id: string }) => ({
          ...t,
          reviewed: feedback?.data?.some(
            (r: { transaction_id: string | null; listing_id: string }) =>
              r.transaction_id
                ? r.transaction_id === t.id
                : r.listing_id === t.listing_id,
          ),
        }),
      ),
      notifications: notifications?.data ?? [],
      messages: messages?.data ?? [],
    };
  });
}
