import { formatPeso } from "@/lib/camflea-workflow";

export function formatListingPrice(listing: {
  price_type: string;
  price: number | null;
  price_min: number | null;
  price_max: number | null;
}) {
  if (listing.price_type === "hidden") return "Price hidden";
  if (listing.price_type === "range") {
    return `${formatPeso(listing.price_min)} – ${formatPeso(listing.price_max)}`;
  }
  return formatPeso(listing.price);
}
