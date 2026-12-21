import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { unwrap } from "../../_shared/security.ts";

export async function rpcAddToCart(db: SupabaseClient, listingId: string): Promise<void> {
  unwrap(await db.rpc("marketplace_add_to_cart", { _listing_id: listingId }));
}

export async function rpcRequestPurchase(db: SupabaseClient, transactionId: string): Promise<void> {
  unwrap(await db.rpc("marketplace_request_purchase", { _transaction_id: transactionId }));
}

export async function rpcTransitionTransaction(
  db: SupabaseClient,
  transactionId: string,
  action: string,
  reason: string | null,
): Promise<void> {
  unwrap(
    await db.rpc("marketplace_transition_transaction", {
      _transaction_id: transactionId,
      _action: action,
      ...(reason ? { _reason: reason } : {}),
    }),
  );
}
