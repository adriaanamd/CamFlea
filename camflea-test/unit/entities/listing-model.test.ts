import { describe, expect, it } from "vitest";

import {
  formatListingPrice,
  formatListingRowPrice,
  formatPeso,
  LISTING_CATEGORIES,
  LISTING_CONDITIONS,
} from "@/entities/listing";

describe("entities/listing model & pricing", () => {
  it("exports canonical category and condition lists", () => {
    expect(LISTING_CATEGORIES.length).toBeGreaterThanOrEqual(7);
    expect(LISTING_CONDITIONS).toEqual(["New", "Like new", "Good", "Fair"]);
  });

  it("formats single, range, and hidden prices consistently", () => {
    expect(formatPeso(250)).toContain("250.00");
    expect(formatPeso(null)).toBe("Price hidden");
    expect(
      formatListingPrice({ priceType: "hidden", price: null, priceMin: null, priceMax: null }),
    ).toBe("Price hidden");
    expect(
      formatListingPrice({ priceType: "range", price: null, priceMin: 100, priceMax: 200 }),
    ).toContain("100.00");
  });

  it("formats snake_case listing rows identically to the legacy helper", () => {
    expect(
      formatListingRowPrice({ price_type: "hidden", price: null, price_min: null, price_max: null }),
    ).toBe("Price hidden");
    expect(
      formatListingRowPrice({ price_type: "single", price: 350, price_min: null, price_max: null }),
    ).toContain("350.00");
    expect(
      formatListingRowPrice({ price_type: "range", price: null, price_min: 100, price_max: 250 }),
    ).toMatch(/100\.00\s–\s.*250\.00/);
  });
});
