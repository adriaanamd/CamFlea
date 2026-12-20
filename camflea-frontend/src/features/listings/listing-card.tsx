import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ShoppingCart } from "lucide-react";
import type { Tables } from "@/integrations/supabase/types";
import { resolvePhotoUrls } from "@/lib/camflea-api";
import { formatListingPrice } from "@/features/listings/format-listing-price";
import { StatusPill } from "@/components/feedback/status-pill";
import { Button } from "@/components/ui/button";

export function ListingCard({
  listing,
  seller,
  showSellerLink = true,
  onAddToCart,
}: {
  listing: Tables<"marketplace_listings">;
  seller?: string | undefined;
  showSellerLink?: boolean;
  onAddToCart?: (() => void) | undefined;
}) {
  const path = listing.photos[0];
  const [image, setImage] = useState<string | null>(
    path && /^https?:\/\//.test(path) ? path : null,
  );
  useEffect(() => {
    if (!path || /^https?:\/\//.test(path)) return;
    let active = true;
    void resolvePhotoUrls([path]).then(([url]) => {
      if (active) setImage(url ?? null);
    });
    return () => {
      active = false;
    };
  }, [path]);
  const unavailable = listing.status !== "available" && listing.status !== "active";
  return (
    <article className="group overflow-hidden rounded-2xl border bg-card shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg focus-within:-translate-y-1 focus-within:shadow-lg">
      <Link
        to="/listing/$listingId"
        params={{ listingId: listing.id }}
        className="block rounded-2xl focus-visible:outline focus-visible:outline-2"
      >
        <div className="relative aspect-[4/3] overflow-hidden bg-muted">
          {image ? (
            <img
              src={image}
              alt={listing.title}
              loading="lazy"
              decoding="async"
              onError={() => setImage(null)}
              className={`h-full w-full object-cover transition duration-500 group-hover:scale-105 ${
                unavailable ? "opacity-70 grayscale-[40%]" : ""
              }`}
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
              No photo
            </div>
          )}
          {unavailable ? (
            <span className="absolute left-3 top-3">
              <StatusPill status={listing.status} />
            </span>
          ) : null}
        </div>
        <div className="space-y-2 p-4">
          <div className="flex items-start justify-between gap-3">
            <h3 className="line-clamp-2 font-semibold leading-snug">{listing.title}</h3>
            <span className="shrink-0 font-semibold text-primary">
              {formatListingPrice(listing)}
            </span>
          </div>
          <p className="text-sm capitalize text-muted-foreground">
            {listing.condition}
            {unavailable ? "" : ` · ${listing.status}`}
          </p>
        </div>
      </Link>
      <div className="flex items-center justify-between gap-3 border-t px-4 py-3 text-sm">
        <div className="min-w-0">
          {showSellerLink ? (
            <Link
              to="/students/$studentId"
              params={{ studentId: listing.seller_id }}
              className="block truncate rounded font-medium text-foreground hover:text-primary hover:underline focus-visible:outline focus-visible:outline-2"
            >
              {seller ?? "Campus student"}
            </Link>
          ) : (
            <span className="block truncate font-medium">{seller ?? "Campus student"}</span>
          )}
        </div>
        {onAddToCart && listing.status === "available" ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-11 min-w-11 shrink-0 sm:min-h-0 sm:min-w-0"
            onClick={onAddToCart}
            aria-label={`Add ${listing.title} to cart`}
          >
            <ShoppingCart aria-hidden="true" />
            <span className="hidden sm:inline">Add to cart</span>
          </Button>
        ) : null}
      </div>
    </article>
  );
}
