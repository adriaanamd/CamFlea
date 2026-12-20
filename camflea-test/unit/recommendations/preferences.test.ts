import { describe, expect, it } from "vitest";
import {
  isPreferenceMatch,
  maxLexicalSimilarity,
  viewerCategoryShares,
} from "../../../camflea-backend/supabase/functions/intelligence-feed/preferences";
import type {
  FeedInteraction,
  FeedListing,
} from "../../../camflea-backend/supabase/functions/intelligence-feed/types";

function makeListing(overrides: Partial<FeedListing> = {}): FeedListing {
  return {
    id: "listing-1",
    title: "Mechanical Keyboard",
    description: "Tactile switches for coding",
    category: "Gadgets & Electronics",
    condition: "Good",
    price_type: "single",
    price: 1500,
    price_min: null,
    price_max: null,
    seller_id: "seller-1",
    is_pinned: false,
    is_verified: false,
    created_at: "2026-12-01T00:00:00Z",
    ...overrides,
  };
}

function makeInteraction(overrides: Partial<FeedInteraction> = {}): FeedInteraction {
  return {
    listing_id: "past-1",
    title: "Wireless Gaming Mouse",
    description: "Used for coding and study",
    category: "Gadgets & Electronics",
    condition: "Good",
    price: 900,
    weight: 0.8,
    ...overrides,
  };
}

describe("preference match evaluation", () => {
  it("returns false when the viewer has no transaction interactions", () => {
    expect(
      isPreferenceMatch({
        listing: makeListing(),
        interactions: [],
        categoryShares: new Map(),
        cbf: 0.9,
        collaborative: 0.9,
      }),
    ).toBe(false);
  });

  it("matches by category share even when diluted by other categories", () => {
    const interactions = [
      makeInteraction({ listing_id: "b1", category: "Books & School Supplies", weight: 1 }),
      makeInteraction({ listing_id: "b2", category: "Books & School Supplies", weight: 1 }),
      makeInteraction({ listing_id: "b3", category: "Books & School Supplies", weight: 1 }),
      makeInteraction({ listing_id: "g1", category: "Gadgets & Electronics", weight: 0.8 }),
    ];
    const shares = viewerCategoryShares(interactions);
    expect(shares.get("gadgets & electronics")).toBeCloseTo(0.8 / 3.8, 5);
    expect(
      isPreferenceMatch({
        listing: makeListing(),
        interactions,
        categoryShares: shares,
        cbf: 0.1,
        collaborative: 0,
      }),
    ).toBe(true);
  });

  it("matches by collaborative score or strong lexical overlap", () => {
    const interactions = [
      makeInteraction({
        listing_id: "past-2",
        title: "Algorithm Study Guide",
        description: "Data structures notes",
        category: "Books & School Supplies",
        weight: 1,
      }),
    ];
    const shares = viewerCategoryShares(interactions);

    expect(
      isPreferenceMatch({
        listing: makeListing({
          title: "Badminton Racket",
          description: "Light frame",
          category: "Sports & Outdoors",
        }),
        interactions,
        categoryShares: shares,
        cbf: 0,
        collaborative: 0.4,
      }),
    ).toBe(true);

    const lexicalListing = makeListing({
      title: "Data Structures Algorithm Notes",
      description: "Clean study guide",
      category: "Other",
    });
    expect(maxLexicalSimilarity(lexicalListing, interactions)).toBeGreaterThanOrEqual(0.25);
    expect(
      isPreferenceMatch({
        listing: lexicalListing,
        interactions,
        categoryShares: shares,
        cbf: 0.1,
        collaborative: 0,
      }),
    ).toBe(true);
  });

  it("does not match unrelated listings with low personal signals", () => {
    const interactions = [makeInteraction({ category: "Books & School Supplies" })];
    const shares = viewerCategoryShares(interactions);
    expect(
      isPreferenceMatch({
        listing: makeListing({
          title: "Badminton Racket",
          description: "Outdoor sports gear",
          category: "Sports & Outdoors",
        }),
        interactions,
        categoryShares: shares,
        cbf: 0.05,
        collaborative: 0.1,
      }),
    ).toBe(false);
  });
});
