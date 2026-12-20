import { Link } from "@tanstack/react-router";
import { BadgeCheck, Eye, MapPin, Pin, ShoppingCart } from "lucide-react";
import { getCategoryMeta } from "./landing-categories";
import { splitDemoTitle, type LandingListing } from "./landing-listings";

import { formatListingRowPrice as formatListingPrice } from "@/entities/listing";

import { useListingPhotoUrl } from "./use-listing-photo-url";

export function StorefrontProductCard({
  listing,
  onQuickView,
}: {
  listing: LandingListing;
  onQuickView: (listing: LandingListing) => void;
}) {
  const imageUrl = useListingPhotoUrl(listing.photos?.[0]);
  const meta = getCategoryMeta(listing.category);
  const CategoryIcon = meta.icon;
  const { isDemo, cleanTitle } = splitDemoTitle(listing.title);
  const priceLabel = formatListingPrice(listing);

  return (
    <article className="landing-product-card">
      <div className={`landing-product-media landing-tone-${meta.tone}`}>
        <button
          type="button"
          className="landing-product-media-btn"
          onClick={() => onQuickView(listing)}
          aria-label={`Quick view ${listing.title}`}
        >
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={listing.title}
              loading="lazy"
              decoding="async"
              className="landing-product-img"
            />
          ) : (
            <div className="landing-product-illustration" aria-hidden="true">
              <div className="landing-product-illustration-icon">
                <CategoryIcon size={34} strokeWidth={1.65} />
              </div>
              <span className="landing-product-illustration-label">{meta.shortName}</span>
            </div>
          )}
        </button>

        <div className="landing-product-badges">
          <span className="landing-badge landing-badge-condition">{listing.condition}</span>
          {listing.is_pinned ? (
            <span className="landing-badge landing-badge-featured">
              <Pin size={11} aria-hidden="true" /> Featured
            </span>
          ) : null}
          {listing.is_verified ? (
            <span className="landing-badge landing-badge-verified">
              <BadgeCheck size={12} aria-hidden="true" /> Verified
            </span>
          ) : null}
        </div>

        <button
          type="button"
          className="landing-quickview-pill"
          onClick={() => onQuickView(listing)}
          aria-label={`Inspect ${cleanTitle}`}
        >
          <Eye size={14} aria-hidden="true" />
          <span>Quick view</span>
        </button>
      </div>

      <div className="landing-product-body">
        <div className="landing-product-meta-top">
          <span className="landing-product-category">{listing.category}</span>
          {isDemo ? <span className="landing-demo-pill">Demo</span> : null}
        </div>

        <h3 className="landing-product-title">
          <button
            type="button"
            className="landing-product-title-btn"
            onClick={() => onQuickView(listing)}
          >
            {isDemo ? <span className="sr-only">[DEMO DATA] </span> : null}
            {cleanTitle}
          </button>
        </h3>

        <div className="landing-product-price-row">
          <strong className="landing-product-price">{priceLabel}</strong>
          {listing.price_type === "range" ? (
            <span className="landing-price-tag">Flexible range</span>
          ) : listing.price_type === "hidden" ? (
            <span className="landing-price-tag">Open to offers</span>
          ) : null}
        </div>

        <p className="landing-product-meetup">
          <MapPin size={14} aria-hidden="true" />
          <span>{listing.meeting_place}</span>
        </p>

        <div className="landing-product-actions">
          <button
            type="button"
            className="landing-card-btn-secondary"
            onClick={() => onQuickView(listing)}
          >
            Details
          </button>
          <Link to="/auth" className="landing-card-btn-primary">
            <ShoppingCart size={14} aria-hidden="true" />
            <span>Sign in to buy</span>
          </Link>
        </div>
      </div>
    </article>
  );
}
