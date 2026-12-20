import { describe, expect, it } from "vitest";

import { queryKeys } from "@/shared/api/query-keys";

describe("queryKeys factory", () => {
  it("produces stable hierarchical keys for marketplace domains", () => {
    expect(queryKeys.marketplace.all).toEqual(["marketplace"]);
    expect(queryKeys.marketplace.bootstrap()).toEqual(["marketplace", "bootstrap"]);
    expect(queryKeys.listings.all).toEqual(["listings"]);
    expect(queryKeys.listings.landing()).toEqual(["listings", "landing"]);
    expect(queryKeys.listings.browse()).toEqual(["listings", "browse"]);
    expect(queryKeys.listings.detail("abc")).toEqual(["listings", "detail", "abc"]);
    expect(queryKeys.listings.watch("abc")).toEqual(["listings", "watch", "abc"]);
    expect(queryKeys.students.all).toEqual(["students"]);
    expect(queryKeys.students.session()).toEqual(["students", "session"]);
    expect(queryKeys.students.publicProfile("stu-1")).toEqual([
      "students",
      "public-profile",
      "stu-1",
    ]);
    expect(queryKeys.transactions.all).toEqual(["transactions"]);
    expect(queryKeys.messages.all).toEqual(["messages"]);
    expect(queryKeys.messages.thread("u-1")).toEqual(["messages", "thread", "u-1"]);
    expect(queryKeys.notifications.all).toEqual(["notifications"]);
    expect(queryKeys.feedback.sellerReviews("s-1")).toEqual(["feedback", "seller-reviews", "s-1"]);
    expect(queryKeys.reports.staff("open", 1)).toEqual(["reports", "staff", "open", 1]);
    expect(queryKeys.admin.workspace()).toEqual(["admin", "workspace"]);
  });

  it("scopes keys with distinct prefixes so account reset clears cleanly", () => {
    expect(queryKeys.marketplace.bootstrap()[0]).toBe(queryKeys.marketplace.all[0]);
    expect(queryKeys.listings.detail("1")[0]).toBe(queryKeys.listings.all[0]);
    expect(queryKeys.messages.thread("1")[0]).toBe(queryKeys.messages.all[0]);
  });
});
