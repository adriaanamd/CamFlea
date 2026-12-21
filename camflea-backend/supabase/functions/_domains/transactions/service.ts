import { type AuthContext, requireUser } from "../../_shared/security.ts";
import { type Body, optStr, str } from "../../_shared/validation.ts";
import { rpcAddToCart, rpcRequestPurchase, rpcTransitionTransaction } from "./repository.ts";

export async function addListingToCart(ctx: AuthContext, body: Body): Promise<{ ok: true }> {
  requireUser(ctx);
  await rpcAddToCart(ctx.db, str(body, "listingId", 64));
  return { ok: true };
}

export async function requestPurchase(ctx: AuthContext, body: Body): Promise<{ ok: true }> {
  requireUser(ctx);
  await rpcRequestPurchase(ctx.db, str(body, "transactionId", 64));
  return { ok: true };
}

export async function transitionTransaction(ctx: AuthContext, body: Body): Promise<{ ok: true }> {
  requireUser(ctx);
  const transactionId = str(body, "transactionId", 64);
  const action = str(body, "action", 32);
  const reason = optStr(body, "reason", 500);
  await rpcTransitionTransaction(ctx.db, transactionId, action, reason);
  return { ok: true };
}
