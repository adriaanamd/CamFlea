import { describe, expect, it } from "vitest";
import {
  rankFeed,
  rankFeedWithMeta,
} from "../../../camflea-backend/supabase/functions/intelligence-feed/rank-feed";
import type {
  FeedListing,
  FeedSignals,
} from "../../../camflea-backend/supabase/functions/intelligence-feed/types";

const NOW = Date.parse("2026-12-20T00:00:00Z");

function makeListing(overrides: Partial<FeedListing> & { id: string }): FeedListing {
  return {
    title: "Campus Item",
    description: "General student item",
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

describe("department-weighted tiered rankFeed", () => {
  it("ranks cold-start CCS user: CCS-posted -> CCS-related -> rest", () => {
    const listings: FeedListing[] = [
      makeListing({
        id: "rest-pinned-popular",
        title: "Dorm Desk Fan",
        category: "Other",
        seller_id: "seller-chtm",
        is_pinned: true,
        is_verified: true,
        created_at: "2026-12-20T00:00:00Z",
      }),
      makeListing({
        id: "ccs-related-keyword",
        title: "Python Programming Book",
        description: "Data structures notes",
        category: "Books & School Supplies",
        seller_id: "seller-cba",
        created_at: "2026-11-01T00:00:00Z",
      }),
      makeListing({
        id: "ccs-related-peer",
        title: "Foldable Study Table",
        description: "Minimal desk",
        category: "Other",
        seller_id: "seller-ceas",
        created_at: "2026-11-05T00:00:00Z",
      }),
      makeListing({
        id: "ccs-posted-old",
        title: "Canvas Tote Bag",
        description: "Everyday bag",
        category: "Clothes & Accessories",
        seller_id: "seller-ccs",
        created_at: "2026-09-01T00:00:00Z",
      }),
      makeListing({
        id: "own-listing",
        title: "My Own Keyboard",
        seller_id: "viewer-ccs",
      }),
    ];

    const signals: FeedSignals = {
      viewer_department: "ccs",
      seller_departments: {
        "seller-ccs": "ccs",
        "seller-cba": "cba",
        "seller-ceas": "ceas",
        "seller-chtm": "chtm",
      },
      department_listings: {
        "ccs-related-peer": 0.6,
      },
      community: {
        other: 1.0,
      },
    };

    const ranked = rankFeedWithMeta(listings, signals, "viewer-ccs", { now: NOW });
    // Within Tier 1 (CCS-related), ccs-related-peer has higher community popularity and is newer.
    expect(ranked.map((entry) => entry.listing.id)).toEqual([
      "ccs-posted-old",
      "ccs-related-peer",
      "ccs-related-keyword",
      "rest-pinned-popular",
    ]);
    expect(ranked.map((entry) => entry.tier)).toEqual([0, 1, 1, 2]);
  });

  it("ranks personalized CCS user across all six strict tiers", () => {
    const listings: FeedListing[] = [
      makeListing({
        id: "tier-5-rest",
        title: "Camping Tent",
        category: "Sports & Outdoors",
        seller_id: "seller-chtm",
        is_pinned: true,
        is_verified: true,
      }),
      makeListing({
        id: "tier-4-pref-other",
        title: "Ceramic Coffee Mug",
        category: "Crafted & Collectibles",
        seller_id: "seller-cahs",
      }),
      makeListing({
        id: "tier-3-nonpref-related",
        title: "Arduino Starter Kit",
        description: "Microcontroller board",
        category: "Gadgets & Electronics",
        seller_id: "seller-cba",
      }),
      makeListing({
        id: "tier-2-nonpref-posted",
        title: "Leather Belt",
        category: "Clothes & Accessories",
        seller_id: "seller-ccs",
      }),
      makeListing({
        id: "tier-1-pref-related",
        title: "Python Algorithms Workbook",
        description: "Handmade coding workbook",
        category: "Crafted & Collectibles",
        seller_id: "seller-cba",
      }),
      makeListing({
        id: "tier-0-pref-posted",
        title: "Handmade Crochet Keychain",
        category: "Crafted & Collectibles",
        seller_id: "seller-ccs",
      }),
    ];

    const signals: FeedSignals = {
      viewer_department: "ccs",
      seller_departments: {
        "seller-ccs": "ccs",
        "seller-cba": "cba",
        "seller-cahs": "cahs",
        "seller-chtm": "chtm",
      },
      interactions: [
        {
          listing_id: "past-craft",
          title: "Art Print Set",
          description: "Minimalist campus prints",
          category: "Crafted & Collectibles",
          condition: "Good",
          price: 450,
          weight: 1.0,
        },
      ],
      community: {
        "sports & outdoors": 1.0,
      },
    };

    const ranked = rankFeedWithMeta(listings, signals, "viewer-ccs", { now: NOW });
    expect(ranked.map((entry) => entry.listing.id)).toEqual([
      "tier-0-pref-posted",
      "tier-1-pref-related",
      "tier-2-nonpref-posted",
      "tier-3-nonpref-related",
      "tier-4-pref-other",
      "tier-5-rest",
    ]);
    expect(ranked.map((entry) => entry.tier)).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it("uses lift-weighted department categories only when above threshold", () => {
    const listings: FeedListing[] = [
      makeListing({
        id: "weak-cat",
        title: "Generic Shirt",
        category: "Clothes & Accessories",
        seller_id: "seller-cba",
      }),
      makeListing({
        id: "strong-cat",
        title: "USB-C Hub",
        category: "Gadgets & Electronics",
        seller_id: "seller-cba",
      }),
    ];
    const signals: FeedSignals = {
      viewer_department: "ccs",
      seller_departments: { "seller-cba": "cba" },
      department_categories: {
        "clothes & accessories": 0.4,
        "gadgets & electronics": 0.75,
      },
    };

    const ranked = rankFeedWithMeta(listings, signals, "viewer-ccs", { now: NOW });
    expect(ranked.map((entry) => [entry.listing.id, entry.tier, entry.isDepartmentRelated])).toEqual([
      ["strong-cat", 1, true],
      ["weak-cat", 2, false],
    ]);
  });

  it("falls back to existing hybrid ranking for anonymous visitors", () => {
    const listings: FeedListing[] = [
      makeListing({
        id: "unpopular-ccs",
        title: "Old Tote",
        category: "Other",
        seller_id: "seller-ccs",
        created_at: "2026-10-01T00:00:00Z",
      }),
      makeListing({
        id: "popular-fresh",
        title: "Trending Bag",
        category: "Clothes & Accessories",
        seller_id: "seller-chtm",
        created_at: "2026-12-20T00:00:00Z",
      }),
    ];
    const signals: FeedSignals = {
      viewer_department: "ccs",
      seller_departments: { "seller-ccs": "ccs", "seller-chtm": "chtm" },
      community: { "clothes & accessories": 1.0 },
    };

    expect(rankFeed(listings, signals, null, { now: NOW }).map((item) => item.id)).toEqual([
      "popular-fresh",
      "unpopular-ccs",
    ]);
  });

  it("breaks ties deterministically by hybrid score, freshness, and id", () => {
    const listings: FeedListing[] = [
      makeListing({ id: "b-item", seller_id: "seller-ccs", created_at: "2026-12-19T00:00:00Z" }),
      makeListing({ id: "a-item", seller_id: "seller-ccs", created_at: "2026-12-19T00:00:00Z" }),
      makeListing({ id: "newer", seller_id: "seller-ccs", created_at: "2026-12-20T00:00:00Z" }),
    ];
    const signals: FeedSignals = {
      viewer_department: "ccs",
      seller_departments: { "seller-ccs": "ccs" },
    };

    expect(rankFeed(listings, signals, "viewer-ccs", { now: NOW }).map((item) => item.id)).toEqual([
      "newer",
      "a-item",
      "b-item",
    ]);
  });
});
