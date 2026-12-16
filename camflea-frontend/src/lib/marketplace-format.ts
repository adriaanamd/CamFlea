import type { Listing, Profile } from "@/lib/camflea-api";
import { formatPeso } from "@/lib/camflea-workflow";

export function nameOf(profile?: Profile | null) {
  if (!profile) return "Campus student";
  return [profile.first_name, profile.last_name].filter(Boolean).join(" ") || "Campus student";
}

export function priceOf(listing: Listing) {
  if (listing.price_type === "hidden") return "Price hidden";
  if (listing.price_type === "range") {
    return `${formatPeso(listing.price_min)} – ${formatPeso(listing.price_max)}`;
  }
  return formatPeso(listing.price);
}

export function shortDate(value: string) {
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(new Date(value));
}
