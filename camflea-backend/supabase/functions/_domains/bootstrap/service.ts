import type { AuthContext } from "../../_shared/security.ts";
import { fetchBootstrapData, fetchLinkedProfiles } from "./repository.ts";

export async function loadMarketplaceBootstrap(ctx: AuthContext) {
  const user = ctx.user;
  const authed = Boolean(user) && !(ctx.mfaRequired && !ctx.mfaVerified);
  const data = await fetchBootstrapData(ctx.db, authed ? user!.id : null);

  if (!user || !authed) {
    return {
      userId: null,
      profile: null,
      profiles: {},
      listings: data.listings,
      transactions: [],
      notifications: [],
      messages: [],
    };
  }

  const linked = new Set<string>([user.id]);
  for (const row of data.listings) linked.add(row.seller_id);
  for (const row of data.transactions) {
    linked.add(row.buyer_id);
    linked.add(row.seller_id);
  }
  for (const row of data.messages) {
    linked.add(row.sender_id);
    linked.add(row.recipient_id);
  }

  const rows = await fetchLinkedProfiles(ctx.db, [...linked]);
  const profiles = Object.fromEntries(rows.map((row) => [row.user_id, row]));

  return {
    userId: user.id,
    profile: profiles[user.id] ?? null,
    profiles,
    listings: data.listings,
    transactions: data.transactions.map((t) => ({
      ...t,
      reviewed: data.feedback.some((r) =>
        r.transaction_id ? r.transaction_id === t.id : r.listing_id === t.listing_id
      ),
    })),
    notifications: data.notifications,
    messages: data.messages,
  };
}
