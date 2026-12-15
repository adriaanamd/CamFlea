import { searchRank } from "./search";
import { formatPeso } from "@/lib/camflea-workflow";
import { LISTING_CATEGORIES, LISTING_CONDITIONS } from "@/lib/domain/listings";

export const browseCategories = LISTING_CATEGORIES;

export const browseConditions = LISTING_CONDITIONS;

export type BrowseListing = {
  id: string;
  title: string;
  description: string;
  category: string;
  condition: string;
  meeting_place: string;
  price_type: string;
  price: number | null;
  price_min: number | null;
  price_max: number | null;
  created_at: string;
  seller_id?: string;
  sellerSchool?: string | null;
  status?: string;
};

export type BrowseOptions = {
  query: string;
  category: string;
  condition: string;
  sort: "recommended" | "newest" | "price-low" | "price-high";
  availableOnly?: boolean;
  minPrice?: number | null;
  maxPrice?: number | null;
  school?: string;
  itemTypes?: string[];
};

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

function comparablePrice(listing: BrowseListing) {
  if (listing.price_type === "range") return listing.price_min ?? Number.POSITIVE_INFINITY;
  if (listing.price_type === "hidden") return Number.POSITIVE_INFINITY;
  return listing.price ?? Number.POSITIVE_INFINITY;
}

function priceBounds(listing: BrowseListing): { min: number; max: number } | null {
  if (listing.price_type === "hidden") return null;
  if (listing.price_type === "range") {
    const min = listing.price_min ?? listing.price_max;
    const max = listing.price_max ?? listing.price_min;
    if (min == null && max == null) return null;
    return { min: min ?? max!, max: max ?? min! };
  }
  if (listing.price == null) return null;
  return { min: listing.price, max: listing.price };
}

export function formatListingPrice(
  listing: Pick<BrowseListing, "price_type" | "price" | "price_min" | "price_max">,
) {
  if (listing.price_type === "hidden") return "Price hidden";
  if (listing.price_type === "range") {
    return `${formatPeso(listing.price_min)} – ${formatPeso(listing.price_max)}`;
  }
  return formatPeso(listing.price);
}

export function filterAndSortListings<T extends BrowseListing>(
  listings: readonly T[],
  options: BrowseOptions,
): T[] {
  const query = options.query.trim().toLocaleLowerCase();
  const ranks = new Map<T, number>();
  const filtered = listings.filter((listing) => {
    const rank = searchRank(query, [
      listing.title,
      listing.description,
      listing.category,
      listing.meeting_place,
    ]);
    if (rank < 0) return false;
    ranks.set(listing, rank);
    const matchesCategory = options.category === "all" || same(listing.category, options.category);
    const matchesCondition =
      options.condition === "all" || same(listing.condition, options.condition);
    const matchesStatus =
      !options.availableOnly || !listing.status || listing.status === "available";
    const matchesSchool =
      !options.school ||
      options.school === "all" ||
      same(listing.sellerSchool ?? "", options.school);
    const matchesType =
      !options.itemTypes?.length ||
      options.itemTypes.some((itemType) => same(listing.category, itemType));
    const bounds = priceBounds(listing);
    const minPrice = options.minPrice ?? null;
    const maxPrice = options.maxPrice ?? null;
    const matchesMinPrice = minPrice == null || (bounds !== null && bounds.max >= minPrice);
    const matchesMaxPrice = maxPrice == null || (bounds !== null && bounds.min <= maxPrice);
    return (
      matchesCategory &&
      matchesCondition &&
      matchesStatus &&
      matchesSchool &&
      matchesType &&
      matchesMinPrice &&
      matchesMaxPrice
    );
  });

  return filtered.sort((left, right) => {
    if (options.sort === "recommended") return ranks.get(left)! - ranks.get(right)!;
    if (options.sort === "newest") return right.created_at.localeCompare(left.created_at);
    const leftPrice = comparablePrice(left);
    const rightPrice = comparablePrice(right);
    if (leftPrice !== rightPrice && !Number.isFinite(leftPrice)) return 1;
    if (leftPrice !== rightPrice && !Number.isFinite(rightPrice)) return -1;
    if (leftPrice === rightPrice) {
      return right.created_at.localeCompare(left.created_at);
    }
    const difference = leftPrice - rightPrice;
    return options.sort === "price-low" ? difference : -difference;
  });
}
