import { formatListingPrice } from "@/features/listings/format-listing-price";
import { describe, expect, it } from "vitest";

import {
  browseCategories,
  browseConditions,
  filterAndSortListings,
  type BrowseListing,
} from "@/features/browse/search/filter-listings";

const listings: BrowseListing[] = [
  {
    id: "book",
    title: "Calculus book",
    description: "Clean textbook",
    category: "books & school supplies",
    condition: "gently used",
    meeting_place: "Library",
    price_type: "single",
    price: 500,
    price_min: null,
    price_max: null,
    created_at: "2026-11-10T00:00:00.000Z",
  },
  {
    id: "shirt",
    title: "Campus jacket",
    description: "Warm and clean",
    category: "clothes & accessories",
    condition: "brand new",
    meeting_place: "Main gate",
    price_type: "range",
    price: null,
    price_min: 700,
    price_max: 900,
    created_at: "2026-11-12T00:00:00.000Z",
  },
  {
    id: "camera",
    title: "Film camera",
    description: "Good lens",
    category: "gadgets & electronics",
    condition: "heavily used",
    meeting_place: "Library",
    price_type: "hidden",
    price: null,
    price_min: null,
    price_max: null,
    created_at: "2026-11-11T00:00:00.000Z",
  },
];

describe("browse domain", () => {
  it("ranks literal matches ahead of related items and handles a transposed letter", () => {
    const items = ["Laptop", "Gadgets bundle", "Basketball"].map(title => ({
      ...listings[0]!, title, category: "Other", description: "", meeting_place: "Library",
    }));
    const search = (query: string) => filterAndSortListings(items, {
      query, category:"all", condition:"all", sort:"recommended",
    }).map(item => item.title);
    expect(search("gadgets")).toEqual(["Gadgets bundle", "Laptop"]);
    expect(search("lapotp")).toEqual(["Laptop"]);
  });

  it("exposes the supported category and condition values", () => {
    expect(browseCategories).toContain("Sports & Outdoors");
    expect(browseCategories).toContain("Crafted & Collectibles");
    expect(browseConditions).toEqual(["New", "Like new", "Good", "Fair"]);
  });

  it("searches all supported text fields before applying filters and sort", () => {
    expect(
      filterAndSortListings(listings, {
        query: "library",
        category: "all",
        condition: "all",
        sort: "price-low",
      }).map(({ id }) => id),
    ).toEqual(["book", "camera"]);
  });

  it("sorts numeric prices and keeps hidden prices after priced listings", () => {
    expect(
      filterAndSortListings(listings, {
        query: "",
        category: "all",
        condition: "all",
        sort: "price-high",
      }).map(({ id }) => id),
    ).toEqual(["shirt", "book", "camera"]);
  });

  it("formats single, range, and hidden prices without exposing a hidden amount", () => {
    expect(formatListingPrice(listings[0]!)).toMatch(/₱.*500/);
    expect(formatListingPrice(listings[1]!)).toMatch(/₱.*700.*₱.*900/);
    expect(formatListingPrice(listings[2]!)).toBe("Price hidden");
  });
});
