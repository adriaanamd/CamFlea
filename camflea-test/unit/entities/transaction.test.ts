import { describe, expect, it } from "vitest";

import { allowedTransactionActions, canTakeTransactionAction } from "@/entities/transaction";

describe("entities/transaction rules", () => {
  it("lists allowed actions per actor and status", () => {
    expect(allowedTransactionActions("cart", "buyer")).toEqual(["request", "cancel"]);
    expect(allowedTransactionActions("requested", "seller")).toEqual(["accept", "cancel"]);
    expect(allowedTransactionActions("sent", "buyer")).toEqual(["received", "cancel"]);
    expect(allowedTransactionActions("received", "seller")).toEqual(["complete", "cancel"]);
    expect(allowedTransactionActions("completed", "buyer")).toEqual([]);
  });

  it("guards invalid transitions cleanly", () => {
    expect(canTakeTransactionAction("cart", "accept", "seller")).toBe(false);
    expect(canTakeTransactionAction("requested", "accept", "seller")).toBe(true);
    expect(canTakeTransactionAction("cancelled", "cancel")).toBe(false);
  });
});
