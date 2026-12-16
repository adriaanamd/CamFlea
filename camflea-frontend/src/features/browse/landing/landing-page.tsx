import { LandingHero } from "@/features/browse/landing/landing-hero";
import { LandingFooter, LandingInfo } from "@/features/browse/landing/landing-information";
import { Link, useNavigate } from "@tanstack/react-router";
import { Filter, MapPin, RotateCcw, ShoppingBag, SlidersHorizontal } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { CATEGORY_META } from "./landing-categories";
import { LandingHeader } from "./landing-header";
import { loadLandingListings, type LandingListing } from "./landing-listings";
import { StorefrontProductCard } from "./landing-product-card";
import { ProductQuickViewModal } from "./landing-quick-view";
export type { LandingListing } from "./landing-listings";

import { filterAndSortListings } from "@/features/browse/search/filter-listings";
import { camfleaApi } from "@/lib/camflea-api";
import { LISTING_CATEGORIES, LISTING_CONDITIONS } from "@/lib/domain/listings";

export function LandingPage({
  loadListings = loadLandingListings,
}: {
  loadListings?: () => Promise<LandingListing[]>;
} = {}) {
  const navigate = useNavigate();

  const [listings, setListings] = useState<LandingListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [condition, setCondition] = useState<string>("all");
  const [meetupSpot, setMeetupSpot] = useState<string>("all");
  const [sort, setSort] = useState<"recommended" | "newest" | "price-low" | "price-high">(
    "recommended",
  );
  const [visibleCount, setVisibleCount] = useState(12);
  const [quickViewListing, setQuickViewListing] = useState<LandingListing | null>(null);

  // Signed-in students skip the landing page and go straight to the marketplace.
  useEffect(() => {
    let active = true;
    void camfleaApi
      .roleRedirect()
      .then((result) => {
        if (active && result.user && !result.roleCheckFailed) {
          void navigate({ to: result.isAdmin ? "/admin" : "/browse", replace: true });
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [navigate]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    void loadListings()
      .then((data) => {
        if (active) {
          setListings(data);
          setError(null);
        }
      })
      .catch(() => {
        if (active) {
          setError("Could not load live campus listings right now.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadListings, reloadTick]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: listings.length };
    for (const cat of LISTING_CATEGORIES) counts[cat] = 0;
    for (const item of listings) {
      const matched = LISTING_CATEGORIES.find(
        (cat) => cat.toLowerCase() === item.category.trim().toLowerCase(),
      );
      if (matched) counts[matched] = (counts[matched] ?? 0) + 1;
    }
    return counts;
  }, [listings]);

  const availableMeetupSpots = useMemo(() => {
    const spots = new Set<string>();
    for (const item of listings) {
      if (item.meeting_place?.trim()) spots.add(item.meeting_place.trim());
    }
    return [...spots];
  }, [listings]);

  const filteredListings = useMemo(() => {
    const base = filterAndSortListings(listings, {
      query,
      category,
      condition,
      sort,
      availableOnly: true,
    });
    if (meetupSpot === "all") return base;
    return base.filter(
      (item) => item.meeting_place.trim().toLowerCase() === meetupSpot.trim().toLowerCase(),
    );
  }, [listings, query, category, condition, sort, meetupSpot]);

  const hasActiveFilters =
    query.trim() !== "" || category !== "all" || condition !== "all" || meetupSpot !== "all";

  function resetFilters() {
    setQuery("");
    setCategory("all");
    setCondition("all");
    setMeetupSpot("all");
    setSort("recommended");
    setVisibleCount(12);
  }

  function selectCategory(nextCategory: string, shouldScroll = false) {
    setCategory(nextCategory);
    setVisibleCount(12);
    if (shouldScroll) {
      document.getElementById("landing-catalog")?.scrollIntoView({ behavior: "smooth" });
    }
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    document.getElementById("landing-catalog")?.scrollIntoView({ behavior: "smooth" });
  }

  const displayedListings = filteredListings.slice(0, visibleCount);
  return (
    <div className="landing">
      <a
        href="#landing-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[200] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:font-semibold focus:text-primary"
      >
        Skip to content
      </a>

      <LandingHeader
        query={query}
        category={category}
        categoryCounts={categoryCounts}
        listingCount={listings.length}
        loading={loading}
        onSearchChange={(value) => {
          setQuery(value);
          setVisibleCount(12);
        }}
        onClearSearch={() => setQuery("")}
        onSearchSubmit={handleSearchSubmit}
        onSelectCategory={selectCategory}
      />

      <main id="landing-main">
        <LandingHero
          loading={loading}
          listings={listings}
          setQuery={setQuery}
          setCategory={setCategory}
          selectCategory={selectCategory}
          setQuickViewListing={setQuickViewListing}
        />

        {/* Shop by Department Bento Grid */}
        <section
          id="landing-categories"
          className="landing-section"
          aria-labelledby="landing-categories-heading"
        >
          <div className="landing-section-header">
            <div>
              <p className="eyebrow">SHOP BY DEPARTMENT</p>
              <h2 id="landing-categories-heading">Every campus category in one place</h2>
            </div>
            {category !== "all" ? (
              <button
                type="button"
                className="landing-text-action"
                onClick={() => selectCategory("all")}
              >
                Show all departments
              </button>
            ) : null}
          </div>

          <div className="landing-category-grid">
            {LISTING_CATEGORIES.map((cat) => {
              const meta = CATEGORY_META[cat];
              const Icon = meta.icon;
              const isSelected = category.toLowerCase() === cat.toLowerCase();
              const count = categoryCounts[cat] ?? 0;

              return (
                <button
                  key={cat}
                  type="button"
                  className={`landing-category-card landing-tone-${meta.tone} ${
                    isSelected ? "is-selected" : ""
                  }`}
                  aria-pressed={isSelected}
                  onClick={() => selectCategory(isSelected ? "all" : cat, true)}
                >
                  <div className="landing-category-card-top">
                    <span className="landing-category-icon" aria-hidden="true">
                      <Icon size={24} strokeWidth={1.75} />
                    </span>
                    <span className="landing-category-count">
                      {loading ? "Browse" : `${count} ${count === 1 ? "item" : "items"}`}
                    </span>
                  </div>
                  <strong>{cat}</strong>
                  <p>{meta.blurb}</p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Live Campus Storefront Catalog */}
        <section
          id="landing-catalog"
          className="landing-section landing-storefront-section"
          aria-labelledby="landing-catalog-heading"
        >
          <div className="landing-storefront-header">
            <div>
              <p className="eyebrow">LIVE CAMPUS STOREFRONT</p>
              <h2 id="landing-catalog-heading">
                {query.trim()
                  ? `Search results for “${query.trim()}”`
                  : category !== "all"
                    ? category
                    : "Available on campus right now"}
              </h2>
              <p className="landing-storefront-subtitle" aria-live="polite">
                {loading
                  ? "Loading available student listings…"
                  : `${filteredListings.length} ${
                      filteredListings.length === 1 ? "available listing" : "available listings"
                    } ready for campus meet-up`}
              </p>
            </div>

            <div className="landing-storefront-controls">
              <div className="landing-control-field">
                <label htmlFor="landing-condition-filter">
                  <Filter size={13} aria-hidden="true" /> Condition
                </label>
                <select
                  id="landing-condition-filter"
                  aria-label="Filter by condition"
                  value={condition}
                  onChange={(event) => {
                    setCondition(event.target.value);
                    setVisibleCount(12);
                  }}
                >
                  <option value="all">All conditions</option>
                  {LISTING_CONDITIONS.map((cond) => (
                    <option key={cond} value={cond}>
                      {cond}
                    </option>
                  ))}
                </select>
              </div>

              <div className="landing-control-field">
                <label htmlFor="landing-meetup-filter">
                  <MapPin size={13} aria-hidden="true" /> Meet-up spot
                </label>
                <select
                  id="landing-meetup-filter"
                  aria-label="Filter by meet-up spot"
                  value={meetupSpot}
                  onChange={(event) => {
                    setMeetupSpot(event.target.value);
                    setVisibleCount(12);
                  }}
                >
                  <option value="all">All campus spots</option>
                  {availableMeetupSpots.map((spot) => (
                    <option key={spot} value={spot}>
                      {spot}
                    </option>
                  ))}
                </select>
              </div>

              <div className="landing-control-field">
                <label htmlFor="landing-sort-select">
                  <SlidersHorizontal size={13} aria-hidden="true" /> Sort by
                </label>
                <select
                  id="landing-sort-select"
                  aria-label="Sort listings"
                  value={sort}
                  onChange={(event) =>
                    setSort(
                      event.target.value as "recommended" | "newest" | "price-low" | "price-high",
                    )
                  }
                >
                  <option value="recommended">Recommended for you</option>
                  <option value="newest">Newest</option>
                  <option value="price-low">Price: low to high</option>
                  <option value="price-high">Price: high to low</option>
                </select>
              </div>

              {hasActiveFilters ? (
                <button type="button" className="landing-reset-btn" onClick={resetFilters}>
                  <RotateCcw size={14} aria-hidden="true" />
                  <span>Reset filters</span>
                </button>
              ) : null}
            </div>
          </div>

          {/* Campus Meet-up Quick Filter Bar */}
          <div className="landing-meetup-strip" aria-label="Filter by campus meet-up location">
            <span className="landing-meetup-strip-label">
              <MapPin size={14} aria-hidden="true" /> Popular meet-up zones:
            </span>
            <div className="landing-meetup-chips">
              <button
                type="button"
                className={`landing-meetup-chip ${meetupSpot === "all" ? "is-active" : ""}`}
                aria-pressed={meetupSpot === "all"}
                onClick={() => setMeetupSpot("all")}
              >
                All spots
              </button>
              {availableMeetupSpots.map((spot) => {
                const active = meetupSpot.toLowerCase() === spot.toLowerCase();
                return (
                  <button
                    key={spot}
                    type="button"
                    className={`landing-meetup-chip ${active ? "is-active" : ""}`}
                    aria-pressed={active}
                    onClick={() => setMeetupSpot(active ? "all" : spot)}
                  >
                    {spot}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Product Grid States */}
          {loading ? (
            <div
              className="landing-product-grid"
              role="status"
              aria-busy="true"
              aria-label="Loading campus listings"
            >
              <span className="sr-only">Loading campus listings…</span>
              {Array.from({ length: 8 }, (_, index) => (
                <div key={index} className="landing-product-skeleton" aria-hidden="true">
                  <div className="landing-skeleton-media" />
                  <div className="landing-skeleton-body">
                    <div className="landing-skeleton-line landing-skeleton-short" />
                    <div className="landing-skeleton-line" />
                    <div className="landing-skeleton-line landing-skeleton-medium" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="landing-state-box" role="alert">
              <ShoppingBag size={28} aria-hidden="true" />
              <h3>Could not load live listings</h3>
              <p>{error}</p>
              <button
                type="button"
                className="landing-cta"
                onClick={() => setReloadTick((value) => value + 1)}
              >
                Try again
              </button>
            </div>
          ) : displayedListings.length > 0 ? (
            <>
              <div className="landing-product-grid">
                {displayedListings.map((listing) => (
                  <StorefrontProductCard
                    key={listing.id}
                    listing={listing}
                    onQuickView={setQuickViewListing}
                  />
                ))}
              </div>

              {filteredListings.length > visibleCount ? (
                <div className="landing-load-more">
                  <p>
                    Showing {displayedListings.length} of {filteredListings.length} matching campus
                    listings
                  </p>
                  <button
                    type="button"
                    className="landing-load-more-btn"
                    onClick={() => setVisibleCount((prev) => prev + 12)}
                  >
                    Show more listings
                  </button>
                </div>
              ) : null}
            </>
          ) : (
            <div className="landing-state-box">
              <ShoppingBag size={28} aria-hidden="true" />
              <h3>
                {hasActiveFilters
                  ? "No listings match your current filters"
                  : "No campus listings are available yet"}
              </h3>
              <p>
                {hasActiveFilters
                  ? "Try clearing a filter or searching for another item or campus meet-up location."
                  : "Sign in with your student account to post the first item on campus."}
              </p>
              {hasActiveFilters ? (
                <button type="button" className="landing-cta" onClick={resetFilters}>
                  Reset all filters
                </button>
              ) : (
                <Link to="/auth" className="landing-cta">
                  Sign in to post an item
                </Link>
              )}
            </div>
          )}
        </section>

        <LandingInfo />
      </main>
      <LandingFooter selectCategory={selectCategory} />

      {quickViewListing ? (
        <ProductQuickViewModal
          listing={quickViewListing}
          onClose={() => setQuickViewListing(null)}
        />
      ) : null}
    </div>
  );
}
