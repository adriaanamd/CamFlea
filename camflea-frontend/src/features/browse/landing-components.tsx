import { Link } from "@tanstack/react-router";
import {
  BadgeCheck,
  CheckCircle2,
  Eye,
  MapPin,
  MessageCircle,
  Pin,
  ShoppingCart,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import {
  cleanDemoDescription,
  getCategoryMeta,
  splitDemoTitle,
  type LandingListing,
} from "./landing-data";

import { formatListingPrice } from "@/features/browse/domain";
import { resolvePhotoUrls } from "@/lib/camflea-api";

function useListingPhotoUrl(path: string | undefined) {
  const isDirectUrl = Boolean(path && /^https?:\/\//.test(path));
  const [url, setUrl] = useState<string | null>(isDirectUrl && path ? path : null);

  useEffect(() => {
    if (!path) return;
    if (/^https?:\/\//.test(path)) {
      setUrl(path);
      return;
    }
    let active = true;
    void resolvePhotoUrls([path])
      .then(([signed]) => {
        if (active) setUrl(signed ?? null);
      })
      .catch(() => {
        if (active) setUrl(null);
      });
    return () => {
      active = false;
    };
  }, [path]);

  if (!path) return null;
  if (isDirectUrl) return path;
  return url;
}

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

export function ProductQuickViewModal({
  listing,
  onClose,
}: {
  listing: LandingListing;
  onClose: () => void;
}) {
  const imageUrl = useListingPhotoUrl(listing.photos?.[0]);
  const meta = getCategoryMeta(listing.category);
  const CategoryIcon = meta.icon;
  const { isDemo, cleanTitle } = splitDemoTitle(listing.title);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="landing-modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="landing-modal-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="landing-quickview-title"
      >
        <button
          type="button"
          className="landing-modal-close"
          onClick={onClose}
          aria-label="Close quick view"
        >
          <X size={18} aria-hidden="true" />
        </button>

        <div className={`landing-modal-media landing-tone-${meta.tone}`}>
          {imageUrl ? (
            <img src={imageUrl} alt={listing.title} className="landing-modal-img" />
          ) : (
            <div className="landing-modal-illustration" aria-hidden="true">
              <div className="landing-modal-illustration-icon">
                <CategoryIcon size={54} strokeWidth={1.5} />
              </div>
              <span>{listing.category}</span>
            </div>
          )}
          <div className="landing-modal-badges">
            <span className="landing-badge landing-badge-condition">{listing.condition}</span>
            <span className="landing-badge landing-badge-available">
              <CheckCircle2 size={12} aria-hidden="true" /> Available on campus
            </span>
          </div>
        </div>

        <div className="landing-modal-content">
          <div className="landing-modal-kicker">
            <span>{listing.category}</span>
            {listing.is_verified ? (
              <span className="landing-verified-inline">
                <BadgeCheck size={14} aria-hidden="true" /> Verified listing
              </span>
            ) : null}
            {isDemo ? <span className="landing-demo-pill">Demo listing</span> : null}
          </div>

          <h2 id="landing-quickview-title">
            {isDemo ? <span className="sr-only">[DEMO DATA] </span> : null}
            {cleanTitle}
          </h2>

          <div className="landing-modal-price-block">
            <strong className="landing-modal-price">{formatListingPrice(listing)}</strong>
            <span className="landing-modal-price-note">
              {listing.price_type === "range"
                ? "Negotiable within seller's price range"
                : listing.price_type === "hidden"
                  ? "Message seller to discuss price"
                  : "Campus meet-up price · No buyer fees"}
            </span>
          </div>

          <div className="landing-modal-description">
            <h3>Item description</h3>
            <p>{cleanDemoDescription(listing.description)}</p>
          </div>

          <div className="landing-modal-meetup-box">
            <div className="landing-modal-meetup-icon" aria-hidden="true">
              <MapPin size={18} />
            </div>
            <div>
              <span>CAMPUS MEET-UP SPOT</span>
              <strong>{listing.meeting_place}</strong>
              <p>Inspect the item in person at this campus location before completing payment.</p>
            </div>
          </div>

          <div className="landing-modal-cta-group">
            <Link to="/auth" className="landing-modal-cta-primary">
              <ShoppingCart size={18} aria-hidden="true" />
              <span>Sign in to add to cart</span>
            </Link>
            <Link to="/auth" className="landing-modal-cta-secondary">
              <MessageCircle size={18} aria-hidden="true" />
              <span>Message seller</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
