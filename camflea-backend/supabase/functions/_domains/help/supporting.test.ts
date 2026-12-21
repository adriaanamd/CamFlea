import { assertDeepEqual, assertEqual, assertThrowsAsync } from "../../_testing/assertions.ts";
import { createMockAuthContext } from "../../_testing/mock-db.ts";
import { markNotificationsRead } from "../notifications/service.ts";
import { getSellerReviews, submitPurchaseFeedback } from "../feedback/service.ts";
import { answerHelpQuestion } from "../help/service.ts";

Deno.test("markNotificationsRead routes all:true and single id to matching RPCs", async () => {
  const calls: string[] = [];
  const db = {
    rpc: (name: string) => {
      calls.push(name);
      return Promise.resolve({ data: null, error: null });
    },
  };
  const ctx = createMockAuthContext(db);
  await markNotificationsRead(ctx, { all: true });
  await markNotificationsRead(ctx, { id: "n-1" });
  assertDeepEqual(calls, [
    "marketplace_mark_all_notifications_read",
    "marketplace_mark_notification_read",
  ]);
});

Deno.test("feedback service validates rating bounds and fetches seller reviews", async () => {
  const db = {
    rpc: (name: string) =>
      Promise.resolve({
        data: name === "seller_reviews" ? [{ rating: 5, message: "Fast" }] : null,
        error: null,
      }),
  };
  const ctx = createMockAuthContext(db);
  assertEqual((await getSellerReviews(ctx, "s-1")).reviews.length, 1);
  await assertThrowsAsync(
    () => getSellerReviews(ctx, ""),
    "Seller required",
  );
  await assertThrowsAsync(
    () => submitPurchaseFeedback(ctx, { transactionId: "t-1", rating: 6 }),
    "Choose a rating from 1 to 5.",
  );
  assertEqual((await submitPurchaseFeedback(ctx, { transactionId: "t-1", rating: 5 })).ok, true);
});

Deno.test("answerHelpQuestion matches local guide topics deterministically and falls back safely", async () => {
  const ctx = createMockAuthContext({});
  const matched = await answerHelpQuestion(ctx, { question: "How do I cancel a transaction?" });
  assertEqual(
    matched.answer,
    "Open My transactions and choose Cancel on an active transaction. You can include a reason before confirming.",
  );
  const unmatched = await answerHelpQuestion(ctx, { question: "zzzzz xxxxx" });
  assertEqual(
    unmatched.answer,
    "I couldn't match that question. Try asking about listings, buying, messages or reports.",
  );
});
