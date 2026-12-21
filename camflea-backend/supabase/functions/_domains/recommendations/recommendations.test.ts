import { assertDeepEqual, assertEqual } from "../../_testing/assertions.ts";
import { rankFeed, rankFeedWithMeta } from "./rank-feed.ts";
import type { FeedListing, FeedSignals } from "./types.ts";

const NOW = Date.parse("2026-12-20T00:00:00Z");

function makeListing(overrides: Partial<FeedListing> & { id: string }): FeedListing {
  return {
    title: "Campus Item",
    description: "General item",
    category: "Other",
    condition: "Good",
    price_type: "single",
    price: 500,
    price_min: null,
    price_max: null,
    seller_id: "seller-other",
    is_pinned: false,
    is_verified: false,
    created_at: "2026-12-19T00:00:00Z",
    ...overrides,
  };
}

Deno.test("rankFeed preserves strict 6-tier personalized ordering and deterministic ties", () => {
  const listings: FeedListing[] = [
    makeListing({
      id: "t5",
      title: "Tent",
      category: "Sports",
      seller_id: "chtm",
      is_pinned: true,
    }),
    makeListing({ id: "t4", title: "Mug", category: "Crafts", seller_id: "cahs" }),
    makeListing({
      id: "t3",
      title: "Arduino Kit",
      description: "Microcontroller",
      category: "Tech",
      seller_id: "cba",
    }),
    makeListing({ id: "t2", title: "Belt", category: "Clothes", seller_id: "ccs" }),
    makeListing({
      id: "t1",
      title: "Python Algorithms Notes",
      category: "Crafts",
      seller_id: "cba",
    }),
    makeListing({ id: "t0", title: "Crochet Keychain", category: "Crafts", seller_id: "ccs" }),
    makeListing({ id: "own", title: "My Item", seller_id: "viewer" }),
  ];
  const signals: FeedSignals = {
    viewer_department: "ccs",
    seller_departments: { ccs: "ccs", cba: "cba", cahs: "cahs", chtm: "chtm" },
    interactions: [{
      listing_id: "past",
      title: "Art Print",
      description: "Prints",
      category: "Crafts",
      condition: "Good",
      price: 450,
      weight: 1,
    }],
    community: { sports: 1 },
  };
  const ranked = rankFeedWithMeta(listings, signals, "viewer", { now: NOW });
  assertDeepEqual(ranked.map((r) => r.listing.id), ["t0", "t1", "t2", "t3", "t4", "t5"]);
  assertDeepEqual(ranked.map((r) => r.tier), [0, 1, 2, 3, 4, 5]);
});

Deno.test("rankFeed falls back to hybrid ordering for anonymous callers and breaks ties by id", () => {
  const listings: FeedListing[] = [
    makeListing({ id: "b", seller_id: "ccs", created_at: "2026-12-19T00:00:00Z" }),
    makeListing({ id: "a", seller_id: "ccs", created_at: "2026-12-19T00:00:00Z" }),
    makeListing({
      id: "popular",
      category: "Books",
      seller_id: "cba",
      created_at: "2026-12-20T00:00:00Z",
    }),
  ];
  const ranked = rankFeed(
    listings,
    {
      viewer_department: "ccs",
      seller_departments: { ccs: "ccs", cba: "cba" },
      community: { books: 1 },
    },
    null,
    { now: NOW },
  );
  assertDeepEqual(ranked.map((l) => l.id), ["popular", "a", "b"]);
  assertEqual(ranked.length, 3);
});
