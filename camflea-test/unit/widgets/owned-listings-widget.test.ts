import { describe, expect, it } from "vitest";

import { OwnedListings } from "@/widgets/owned-listings";

describe("widgets/owned-listings", () => {
  it("exports OwnedListings component", () => {
    expect(typeof OwnedListings).toBe("function");
  });
});
