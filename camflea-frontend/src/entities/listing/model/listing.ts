import type { Tables } from "@/shared/api/supabase/types";

export type Listing = Tables<"marketplace_listings">;
export type PriceType = "single" | "range" | "hidden";
export type ListingStatus = "available" | "reserved" | "sold" | "removed";

export type ListingPrice = {
  priceType: PriceType;
  price: number | null | undefined;
  priceMin: number | null | undefined;
  priceMax: number | null | undefined;
};

export const LISTING_CATEGORIES = [
  "Books & School Supplies",
  "Clothes & Accessories",
  "Gadgets & Electronics",
  "Sports & Outdoors",
  "Crafted & Collectibles",
  "Instruments & Recreation",
  "Other",
] as const;

export const LISTING_CONDITIONS = ["New", "Like new", "Good", "Fair"] as const;
