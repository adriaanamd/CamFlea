import { Link } from "@tanstack/react-router";
import { BadgeCheck, CheckCircle2, MapPin, MessageCircle, ShoppingCart, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { getCategoryMeta } from "./landing-categories";
import { cleanDemoDescription, splitDemoTitle, type LandingListing } from "./landing-listings";

import { formatListingRowPrice as formatListingPrice } from "@/entities/listing";

import { useListingPhotoUrl } from "./use-listing-photo-url";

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
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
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
          ref={closeButtonRef}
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
