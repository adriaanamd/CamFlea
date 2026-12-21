import { assertDeepEqual, assertEqual, assertThrowsAsync } from "../../_testing/assertions.ts";
import { createMockAuthContext } from "../../_testing/mock-db.ts";
import { addListingToCart, requestPurchase, transitionTransaction } from "./service.ts";

Deno.test("transactions service forwards guarded RPC calls and omits empty reason", async () => {
  const calls: { name: string; args: Record<string, unknown> }[] = [];
  const db = {
    rpc: (name: string, args: Record<string, unknown>) => {
      calls.push({ name, args });
      return Promise.resolve({ data: null, error: null });
    },
  };
  const ctx = createMockAuthContext(db);

  assertEqual((await addListingToCart(ctx, { listingId: "l-1" })).ok, true);
  assertEqual((await requestPurchase(ctx, { transactionId: "t-1" })).ok, true);
  assertEqual(
    (await transitionTransaction(ctx, { transactionId: "t-1", action: "accept" })).ok,
    true,
  );
  assertEqual(
    (await transitionTransaction(ctx, {
      transactionId: "t-1",
      action: "cancel",
      reason: "  Changed mind  ",
    })).ok,
    true,
  );

  assertDeepEqual(calls, [
    { name: "marketplace_add_to_cart", args: { _listing_id: "l-1" } },
    { name: "marketplace_request_purchase", args: { _transaction_id: "t-1" } },
    {
      name: "marketplace_transition_transaction",
      args: { _transaction_id: "t-1", _action: "accept" },
    },
    {
      name: "marketplace_transition_transaction",
      args: { _transaction_id: "t-1", _action: "cancel", _reason: "Changed mind" },
    },
  ]);
});

Deno.test("transactions service rejects signed-out and MFA-unverified callers before RPC", async () => {
  let called = false;
  const db = {
    rpc: () => {
      called = true;
      return Promise.resolve({ data: null, error: null });
    },
  };
  await assertThrowsAsync(
    () => addListingToCart(createMockAuthContext(db, { user: null }), { listingId: "l-1" }),
    "Sign in to continue.",
  );
  await assertThrowsAsync(
    () =>
      transitionTransaction(
        createMockAuthContext(db, { user: { id: "u1" }, mfaRequired: true, mfaVerified: false }),
        { transactionId: "t-1", action: "accept" },
      ),
    "Complete email verification to continue.",
  );
  assertEqual(called, false);
});

Deno.test("transactions service surfaces RPC error messages cleanly", async () => {
  const db = {
    rpc: () => Promise.resolve({ data: null, error: { message: "Listing unavailable" } }),
  };
  await assertThrowsAsync(
    () => requestPurchase(createMockAuthContext(db), { transactionId: "t-1" }),
    "Listing unavailable",
  );
});
