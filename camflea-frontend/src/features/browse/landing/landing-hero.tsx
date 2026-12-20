import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BookOpen,
  Eye,
  Laptop,
  MapPin,
  Search,
  ShoppingCart,
  Sparkles,
} from "lucide-react";
import { getCategoryMeta } from "./landing-categories";
import { TRENDING_SEARCHES } from "./landing-content";
import { splitDemoTitle, type LandingListing } from "./landing-listings";

import { formatListingRowPrice as formatListingPrice } from "@/entities/listing";

export function LandingHero({
  loading,
  listings,
  setQuery,
  setCategory,
  selectCategory,
  setQuickViewListing,
}: {
  loading: boolean;
  listings: LandingListing[];
  setQuery: (query: string) => void;
  setCategory: (category: string) => void;
  selectCategory: (category: string, scroll?: boolean) => void;
  setQuickViewListing: (listing: LandingListing) => void;
}) {
  const spotlightListing = listings[0] ?? null;
  const spotlightMeta = spotlightListing ? getCategoryMeta(spotlightListing.category) : null;
  const SpotlightIcon = spotlightMeta?.icon;
  const spotlightTitle = spotlightListing
    ? splitDemoTitle(spotlightListing.title).cleanTitle
    : null;
  return (
    <section className="landing-hero-section" aria-label="Campus marketplace showcase">
      <div className="landing-hero-bento">
        <div className="landing-hero">
          <div className="landing-hero-eyebrow-row">
            <p className="eyebrow">CAMPUS FINDS, SECOND LIFE</p>
            <span className="landing-live-pill">
              <span className="landing-live-dot" aria-hidden="true" />
              {!loading && listings.length > 0
                ? `${listings.length} active campus listings`
                : "Student-to-student marketplace"}
            </span>
          </div>

          <h1>
            Good finds stay <em>local.</em>
          </h1>

          <p className="landing-lede">
            CamFlea is the student e-commerce marketplace for your campus. Shop second-hand
            textbooks, electronics, dorm essentials, and apparel from classmates—reserve online and
            inspect in person at a campus meet-up spot.
          </p>

          <div className="landing-actions">
            <div className="landing-cta-row">
              <Link to="/auth" className="landing-cta">
                <span>Sign in to get started</span>
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <a href="#landing-catalog" className="landing-cta-secondary">
                Explore live catalog
              </a>
            </div>
            <span className="landing-note">
              Free for students · Verified school sign-in required for cart & chat
            </span>
          </div>

          <div className="landing-trending-row" aria-label="Suggested campus searches">
            <span className="landing-trending-label">Try searching:</span>
            <div className="landing-trending-chips">
              {TRENDING_SEARCHES.map((term) => (
                <button
                  key={term}
                  type="button"
                  className="landing-trending-chip"
                  onClick={() => {
                    setQuery(term);
                    setCategory("all");
                    document
                      .getElementById("landing-catalog")
                      ?.scrollIntoView({ behavior: "smooth" });
                  }}
                >
                  <Search size={12} aria-hidden="true" />
                  <span>{term}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Merchandising Column: Spotlight Deal + Promo Tiles */}
        <div className="landing-merch-column">
          <article
            className="landing-spotlight-card"
            aria-label={spotlightListing ? "Featured campus listing" : "Live catalog status"}
          >
            {spotlightListing && spotlightMeta && SpotlightIcon && spotlightTitle ? (
              <>
                <div className="landing-spotlight-top">
                  <span className="landing-spotlight-tag">
                    <Sparkles size={13} aria-hidden="true" />
                    Featured Campus Find
                  </span>
                  <span className="landing-badge landing-badge-condition">
                    {spotlightListing.condition}
                  </span>
                </div>

                <div className="landing-spotlight-body">
                  <div
                    className={`landing-spotlight-visual landing-tone-${spotlightMeta.tone}`}
                    aria-hidden="true"
                  >
                    <SpotlightIcon size={40} strokeWidth={1.6} />
                  </div>
                  <div className="landing-spotlight-info">
                    <span className="landing-spotlight-category">{spotlightListing.category}</span>
                    <h2>{spotlightTitle}</h2>
                    <div className="landing-spotlight-price">
                      {formatListingPrice(spotlightListing)}
                    </div>
                    <p className="landing-spotlight-meetup">
                      <MapPin size={14} aria-hidden="true" />
                      <span>
                        Meet-up: <strong>{spotlightListing.meeting_place}</strong>
                      </span>
                    </p>
                  </div>
                </div>

                <div className="landing-spotlight-footer">
                  <button
                    type="button"
                    className="landing-spotlight-btn"
                    onClick={() => setQuickViewListing(spotlightListing)}
                  >
                    <Eye size={15} aria-hidden="true" />
                    <span>Inspect listing</span>
                  </button>
                  <Link to="/auth" className="landing-spotlight-buy">
                    <ShoppingCart size={15} aria-hidden="true" />
                    <span>Sign in to reserve</span>
                  </Link>
                </div>
              </>
            ) : (
              <div className="landing-spotlight-empty">
                <Sparkles size={28} aria-hidden="true" />
                <h2>Live campus finds will appear here.</h2>
                <p>
                  There is no featured listing available right now. Browse the catalog when you are
                  ready.
                </p>
                <a href="#landing-catalog" className="landing-spotlight-buy">
                  Browse live catalog
                </a>
              </div>
            )}
          </article>

          <div className="landing-promo-pair">
            <button
              type="button"
              className="landing-promo-tile landing-tone-books"
              onClick={() => selectCategory("Books & School Supplies", true)}
            >
              <div className="landing-promo-icon" aria-hidden="true">
                <BookOpen size={20} />
              </div>
              <div>
                <strong>Semester Books & Lab Gear</strong>
                <span>Textbooks, calculators & drafting kits</span>
              </div>
              <ArrowRight size={16} aria-hidden="true" className="landing-promo-arrow" />
            </button>

            <button
              type="button"
              className="landing-promo-tile landing-tone-gadgets"
              onClick={() => selectCategory("Gadgets & Electronics", true)}
            >
              <div className="landing-promo-icon" aria-hidden="true">
                <Laptop size={20} />
              </div>
              <div>
                <strong>Campus Tech & Desk Setup</strong>
                <span>Keyboards, headphones, lamps & hubs</span>
              </div>
              <ArrowRight size={16} aria-hidden="true" className="landing-promo-arrow" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
