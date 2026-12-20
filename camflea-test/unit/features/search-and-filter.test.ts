import { describe, expect, it } from "vitest";

import { searchRank } from "@/features/search-listings";
import { browseCategories, browseConditions, filterAndSortListings } from "@/features/filter-listings";

describe("features/search-listings & features/filter-listings", () => {
  it("ranks exact matches ahead of related category synonyms and fuzzy typos", () => {
    expect(searchRank("laptop", ["Gaming laptop"])).toBe(0);
    expect(searchRank("gadgets", ["Used MacBook Air"])).toBe(1);
    expect(searchRank("lapotp", ["Gaming laptop"])).toBe(2);
    expect(searchRank("quantum", ["Wooden chair"])).toBe(-1);
  });

  it("filters and sorts listings using injected rank function", () => {
    expect(browseCategories.length).toBeGreaterThanOrEqual(7);
    expect(browseConditions).toEqual(["New", "Like new", "Good", "Fair"]);

    const items = [
      {
        id: "1",
        title: "Expensive Book",
        description: "Math",
        category: "Books & School Supplies",
        condition: "Good",
        meeting_place: "Library",
        price_type: "single",
        price: 500,
        price_min: null,
        price_max: null,
        created_at: "2026-01-01T00:00:00Z",
        status: "available",
      },
      {
        id: "2",
        title: "Cheap Book",
        description: "Physics",
        category: "Books & School Supplies",
        condition: "Good",
        meeting_place: "Library",
        price_type: "single",
        price: 150,
        price_min: null,
        price_max: null,
        created_at: "2026-01-02T00:00:00Z",
        status: "available",
      },
    ];

    const result = filterAndSortListings(items, {
      query: "book",
      category: "all",
      condition: "all",
      sort: "price-low",
    });

    expect(result.map((x) => x.id)).toEqual(["2", "1"]);
  });
});
