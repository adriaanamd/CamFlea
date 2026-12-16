import { describe, expect, it } from "vitest";

import {
  filterAndSortListings,
  type BrowseListing,
} from "@/features/browse/search/filter-listings";

const listing = (overrides: Partial<BrowseListing> = {}): BrowseListing => ({
  id: overrides.id ?? "listing",
  title: "Calculus textbook",
  description: "Good condition textbook",
  category: "Books & School Supplies",
  condition: "Good",
  meeting_place: "Main Library",
  price_type: "single",
  price: 500,
  price_min: null,
  price_max: null,
  created_at: "2026-12-15T00:00:00.000Z",
  seller_id: "seller-1",
  sellerSchool: "Gordon College",
  status: "available",
  ...overrides,
});

const options = (overrides: Partial<Parameters<typeof filterAndSortListings>[1]> = {}) => ({
  query: "",
  category: "all",
  condition: "all",
  sort: "recommended" as const,
  ...overrides,
});

describe("filterAndSortListings", () => {
  it("matches overlapping ranges and excludes hidden prices when a price filter is active", () => {
    const rows = [
      listing({ id: "single", price: 600 }),
      listing({ id: "range", price_type: "range", price: null, price_min: 400, price_max: 800 }),
      listing({ id: "hidden", price_type: "hidden", price: null }),
    ];

    expect(
      filterAndSortListings(rows, options({ minPrice: 700, maxPrice: 900 })).map((row) => row.id),
    ).toEqual(["range"]);
  });

  it("filters by seller school and selected item types", () => {
    const rows = [
      listing({ id: "gordon-books" }),
      listing({ id: "columban-books", sellerSchool: "Columban College" }),
      listing({ id: "gordon-gadget", category: "Gadgets & Electronics" }),
    ];

    expect(
      filterAndSortListings(
        rows,
        options({ school: "Gordon College", itemTypes: ["Gadgets & Electronics"] }),
      ).map((row) => row.id),
    ).toEqual(["gordon-gadget"]);
  });
});
