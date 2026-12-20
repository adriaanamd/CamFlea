import type { ListingPrice } from "../model/listing";

const pesoFormatter = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatPeso(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "Price hidden";
  return pesoFormatter.format(value);
}

export function formatListingPrice(listing: ListingPrice): string {
  if (listing.priceType === "range") {
    if (listing.priceMin === null || listing.priceMin === undefined) return "Price hidden";
    if (listing.priceMax === null || listing.priceMax === undefined) {
      return formatPeso(listing.priceMin);
    }
    return `${formatPeso(listing.priceMin)}–${formatPeso(listing.priceMax)}`;
  }

  if (listing.priceType === "hidden") return "Price hidden";
  return formatPeso(listing.price);
}

/** Formats a snake_case listing database row for display in cards and tables. */
export function formatListingRowPrice(listing: {
  price_type: string;
  price: number | null;
  price_min: number | null;
  price_max: number | null;
}): string {
  if (listing.price_type === "hidden") return "Price hidden";
  if (listing.price_type === "range") {
    return `${formatPeso(listing.price_min)} – ${formatPeso(listing.price_max)}`;
  }
  return formatPeso(listing.price);
}
