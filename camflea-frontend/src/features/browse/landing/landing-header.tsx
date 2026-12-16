import { Link } from "@tanstack/react-router";
import { HandCoins, MapPin, Plus, Search, ShieldCheck, ShoppingBag, X } from "lucide-react";
import { type FormEvent } from "react";
import { CATEGORY_META } from "./landing-categories";
export type { LandingListing } from "./landing-listings";

import { LISTING_CATEGORIES } from "@/lib/domain/listings";

export function LandingHeader({
  query,
  category,
  categoryCounts,
  listingCount,
  loading,
  onSearchChange,
  onClearSearch,
  onSearchSubmit,
  onSelectCategory,
}: {
  query: string;
  category: string;
  categoryCounts: Record<string, number>;
  listingCount: number;
  loading: boolean;
  onSearchChange: (value: string) => void;
  onClearSearch: () => void;
  onSearchSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onSelectCategory: (category: string) => void;
}) {
  return (
    <>
      {/* Top Campus E-Commerce Announcement & Utility Strip */}
      <div className="landing-topbar">
        <div className="landing-topbar-inner">
          <div className="landing-topbar-perks">
            <span className="landing-topbar-item">
              <ShieldCheck size={14} aria-hidden="true" />
              Verified Campus Community
            </span>
            <span className="landing-topbar-sep" aria-hidden="true">
              ·
            </span>
            <span className="landing-topbar-item">
              <MapPin size={14} aria-hidden="true" />
              On-Campus Meet-up & Inspection
            </span>
            <span className="landing-topbar-sep" aria-hidden="true">
              ·
            </span>
            <span className="landing-topbar-item">
              <HandCoins size={14} aria-hidden="true" />
              ₱0 Listing Fees
            </span>
          </div>
          <div className="landing-topbar-links">
            <a href="#landing-catalog">Browse Catalog</a>
            <a href="#landing-categories">Departments</a>
            <a href="#landing-how-it-works">How Buying Works</a>
          </div>
        </div>
      </div>

      {/* Main Sticky Storefront Header */}
      <header className="landing-header">
        <div className="landing-header-inner">
          <Link to="/" className="landing-brand" aria-label="CamFlea campus marketplace home">
            <img src="/camflea-assets/logo-white.png" alt="CamFlea" />
            <span className="landing-brand-tag">CAMPUS STORE</span>
          </Link>

          <form
            className="landing-header-search"
            role="search"
            aria-label="Marketplace product search"
            onSubmit={onSearchSubmit}
          >
            <Search size={18} aria-hidden="true" className="landing-header-search-icon" />
            <input
              type="search"
              role="searchbox"
              aria-label="Search campus marketplace"
              value={query}
              onChange={(event) => {
                onSearchChange(event.target.value);
              }}
              placeholder="Search textbooks, calculators, keyboards, jackets, or meet-up spots…"
            />
            {query ? (
              <button
                type="button"
                className="landing-header-search-clear"
                aria-label="Clear search query"
                onClick={onClearSearch}
              >
                <X size={15} aria-hidden="true" />
              </button>
            ) : null}
            <button type="submit" className="landing-header-search-btn">
              Search
            </button>
          </form>

          <div className="landing-header-actions">
            <Link to="/auth" className="landing-sell-btn">
              <Plus size={16} aria-hidden="true" />
              <span>Sell an item</span>
            </Link>
            <Link to="/auth" className="landing-login">
              Log in
            </Link>
          </div>
        </div>
      </header>

      {/* E-Commerce Department Ribbon */}
      <nav aria-label="Marketplace departments" className="landing-dept-bar">
        <div className="landing-dept-bar-inner">
          <button
            type="button"
            className={`landing-dept-pill ${category === "all" ? "is-active" : ""}`}
            aria-pressed={category === "all"}
            onClick={() => onSelectCategory("all")}
          >
            <ShoppingBag size={15} aria-hidden="true" />
            <span>All Departments</span>
            {!loading && listingCount > 0 ? (
              <span className="landing-dept-count">{categoryCounts["all"]}</span>
            ) : null}
          </button>
          {LISTING_CATEGORIES.map((cat) => {
            const meta = CATEGORY_META[cat];
            const Icon = meta.icon;
            const active = category.toLowerCase() === cat.toLowerCase();
            return (
              <button
                key={cat}
                type="button"
                className={`landing-dept-pill ${active ? "is-active" : ""}`}
                aria-pressed={active}
                onClick={() => onSelectCategory(cat)}
              >
                <Icon size={15} aria-hidden="true" />
                <span>{cat}</span>
                {!loading && (categoryCounts[cat] ?? 0) > 0 ? (
                  <span className="landing-dept-count">{categoryCounts[cat]}</span>
                ) : null}
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
