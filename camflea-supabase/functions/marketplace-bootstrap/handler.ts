import { type AuthContext, getAuthContext, unwrap } from "../_shared/client.ts";
import { createEndpoint } from "../_shared/endpoint.ts";
import { profilesByIds } from "../_shared/validation.ts";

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
    const listings =
      unwrap(
        await ctx.db
          .from("marketplace_listings")
          .select("*")
          .order("created_at", { ascending: false }),
      ) ?? [];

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

    const [transactions, notifications, messages, feedback] = await Promise.all(
      [
        ctx.db
          .from("marketplace_transactions")
          .select("*")
          .order("created_at", { ascending: false }),
        ctx.db
          .from("marketplace_notifications")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(40),
        ctx.db
          .from("marketplace_messages")
          .select("*")
          .order("created_at", { ascending: true })
          .limit(200),
        ctx.db
          .from("marketplace_feedback")
          .select("transaction_id,listing_id")
          .eq("user_id", user.id),
      ],
    );

    const linked = new Set<string>([user.id]);
    listings.forEach((row: { seller_id: string }) => linked.add(row.seller_id));
    (transactions.data ?? []).forEach(
      (row: { buyer_id: string; seller_id: string }) => {
        linked.add(row.buyer_id);
        linked.add(row.seller_id);
      },
    );
    (messages.data ?? []).forEach(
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
      transactions: (transactions.data ?? []).map(
        (t: { id: string; listing_id: string }) => ({
          ...t,
          reviewed: feedback.data?.some(
            (r: { transaction_id: string | null; listing_id: string }) =>
              r.transaction_id
                ? r.transaction_id === t.id
                : r.listing_id === t.listing_id,
          ),
        }),
      ),
      notifications: notifications.data ?? [],
      messages: messages.data ?? [],
    };
  });
}
