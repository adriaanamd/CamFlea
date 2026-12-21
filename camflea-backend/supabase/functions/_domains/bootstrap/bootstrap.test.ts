import { assertDeepEqual, assertEqual, assertThrowsAsync } from "../../_testing/assertions.ts";
import { createMockAuthContext, createQueryChain } from "../../_testing/mock-db.ts";
import { loadMarketplaceBootstrap } from "./service.ts";

const userId = "00000000-0000-4000-8000-000000000001";
const sellerId = "00000000-0000-4000-8000-000000000002";

Deno.test("loadMarketplaceBootstrap returns public listings only for anonymous and MFA-pending callers", async () => {
  const db = {
    from: (table: string) => {
      if (table === "marketplace_listings") {
        return createQueryChain({ data: [{ id: "l1", seller_id: sellerId }], error: null });
      }
      throw new Error(`Unexpected query on ${table}`);
    },
  };
  const anon = await loadMarketplaceBootstrap(createMockAuthContext(db, { user: null }));
  assertEqual(anon.userId, null);
  assertEqual(anon.listings.length, 1);
  assertDeepEqual(anon.transactions, []);

  const mfa = await loadMarketplaceBootstrap(
    createMockAuthContext(db, { user: { id: userId }, mfaRequired: true, mfaVerified: false }),
  );
  assertEqual(mfa.userId, null);
  assertEqual(mfa.listings.length, 1);
});

Deno.test("loadMarketplaceBootstrap surfaces transactions query failure instead of returning empty array", async () => {
  const db = {
    from: (table: string) => {
      if (table === "marketplace_transactions") {
        return createQueryChain({ data: null, error: { message: "transactions unavailable" } });
      }
      return createQueryChain({ data: [], error: null });
    },
  };
  await assertThrowsAsync(
    () => loadMarketplaceBootstrap(createMockAuthContext(db, { user: { id: userId } })),
    "transactions unavailable",
  );
});

Deno.test("loadMarketplaceBootstrap maps reviewed flag and caps listing/transaction queries", async () => {
  const limits: Record<string, number> = {};
  const db = {
    from: (table: string) => {
      const chain = createQueryChain({
        data: table === "marketplace_listings"
          ? [{ id: "l1", seller_id: sellerId }]
          : table === "marketplace_transactions"
          ? [{ id: "t1", buyer_id: userId, seller_id: sellerId, listing_id: "l1" }]
          : table === "marketplace_feedback"
          ? [{ transaction_id: "t1", listing_id: "l1" }]
          : table === "student_profiles"
          ? [{ user_id: userId }, { user_id: sellerId }]
          : [],
        error: null,
      });
      chain.limit = (n: number) => {
        limits[table] = n;
        return chain;
      };
      return chain;
    },
  };
  const payload = await loadMarketplaceBootstrap(
    createMockAuthContext(db, { user: { id: userId } }),
  );
  assertEqual(payload.userId, userId);
  assertEqual(
    (payload.transactions[0] as { reviewed?: boolean }).reviewed,
    true,
  );
  assertEqual(limits["marketplace_listings"], 500);
  assertEqual(limits["marketplace_transactions"], 500);
  assertEqual(limits["marketplace_notifications"], 40);
  assertEqual(limits["marketplace_messages"], 200);
});
