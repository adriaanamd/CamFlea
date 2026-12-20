import { Button } from "@/components/ui/button";
import { FilterRail } from "@/features/browse/catalog/filter-rail";
import { MarketplaceHelp } from "@/features/browse/catalog/marketplace-help";
import {
  filterAndSortListings,
  type BrowseListing,
  type BrowseOptions,
} from "@/features/browse/search/filter-listings";
import { ListingCard } from "@/features/listings/listing-card";
import type { Tables } from "@/integrations/supabase/types";
import { camfleaApi } from "@/lib/camflea-api";
import { Search, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  BROWSE_FILTERS_KEY,
  RECENT_SEARCHES_KEY,
  readRecentSearches,
  readStoredFilters,
} from "./browse-preferences";

type Listing = Tables<"marketplace_listings">;
export type BrowsePageData = {
  listings: Listing[];
  sellers: Record<string, { name: string; school?: string | null; department?: string | null }>;
};
type BrowseProps = {
  listings?: (Listing & { seller?: string })[];
  loadListings?: () => Promise<BrowsePageData>;
  loading?: boolean;
  error?: string | null;
  stale?: boolean;
};

const PAGE_SIZE = 15;

export function BrowsePage({
  listings: initialListings = [],
  loadListings,
  loading: initialLoading = false,
  error: initialError = null,
  stale = false,
}: BrowseProps) {
  const [listings, setListings] = useState<(Listing & { seller?: string })[]>(initialListings);
  const [sellers, setSellers] = useState<BrowsePageData["sellers"]>({});
  const [loading, setLoading] = useState(Boolean(loadListings) || initialLoading);
  const [error, setError] = useState<string | null>(initialError);
  const requestIdRef = useRef(0);
  useEffect(() => {
    if (initialListings.length) setListings(initialListings);
  }, [initialListings]);
  const fetchListings = useCallback(() => {
    if (!loadListings) return;
    const currentRequest = ++requestIdRef.current;
    setLoading(true);
    setError(null);
    void loadListings()
      .then((data) => {
        if (currentRequest === requestIdRef.current) {
          setListings(data.listings);
          setSellers(data.sellers);
          setError(null);
        }
      })
      .catch(() => {
        if (currentRequest === requestIdRef.current) setError("Please try again.");
      })
      .finally(() => {
        if (currentRequest === requestIdRef.current) setLoading(false);
      });
  }, [loadListings]);
  useEffect(() => {
    fetchListings();
    return () => {
      requestIdRef.current += 1;
    };
  }, [fetchListings]);
  const [options, setOptions] = useState<BrowseOptions>({
    query: "",
    category: "all",
    condition: "all",
    sort: "recommended",
    availableOnly: false,
    minPrice: null,
    maxPrice: null,
    school: "all",
    itemTypes: [],
    ...readStoredFilters(),
  });
  const [recentSearches, setRecentSearches] = useState<string[]>(readRecentSearches);
  const [searchFocused, setSearchFocused] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (typeof window === "undefined" || !window.localStorage) return;
    window.localStorage.setItem(
      BROWSE_FILTERS_KEY,
      JSON.stringify({
        query: options.query,
        category: options.category,
        condition: options.condition,
        sort: options.sort,
        availableOnly: Boolean(options.availableOnly),
        minPrice: options.minPrice ?? null,
        maxPrice: options.maxPrice ?? null,
        school: options.school ?? "all",
        itemTypes: options.itemTypes ?? [],
      }),
    );
  }, [options]);
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [options]);
  function rememberSearch(value: string) {
    const query = value.trim().replace(/\s+/g, " ").slice(0, 120);
    if (query.length < 2) return;
    const next = [
      query,
      ...recentSearches.filter((item) => item.toLowerCase() !== query.toLowerCase()),
    ].slice(0, 5);
    setRecentSearches(next);
    if (typeof window !== "undefined" && window.localStorage)
      window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
  }
  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    rememberSearch(options.query);
    setSearchFocused(false);
  }
  async function addToCart(listing: Listing) {
    try {
      await camfleaApi.addToCart(listing.id);
      toast.success("Added to your cart");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not add this item to your cart.");
    }
  }
  const listingsWithSchools = useMemo(
    () =>
      listings.map((listing) => ({
        ...listing,
        sellerSchool: listing.seller_id ? sellers[listing.seller_id]?.school : null,
      })),
    [listings, sellers],
  );
  const results = useMemo(
    () => filterAndSortListings(listingsWithSchools as BrowseListing[], options),
    [listingsWithSchools, options],
  );
  const schools = useMemo(
    () =>
      [
        ...new Set(
          Object.values(sellers)
            .map((seller) => seller.school?.trim())
            .filter((school): school is string => Boolean(school)),
        ),
      ].sort(),
    [sellers],
  );
  const visibleResults = results.slice(0, visibleCount);
  const hasMore = visibleResults.length < results.length;
  return (
    <div className="browse-page">
      <header className="page-heading">
        <div>
          <p className="eyebrow">CAMPUS FINDS, SECOND LIFE</p>
          <h1>
            Find your next <em>good thing.</em>
          </h1>
          <p className="page-intro">Browse useful items listed by your campus community.</p>
        </div>
        <MarketplaceHelp />
      </header>
      <form className="browse-search" onSubmit={submitSearch}>
        <label htmlFor="browse-search-input">Search the campus marketplace</label>
        <div
          ref={searchBoxRef}
          className="relative"
          onBlur={(event) => {
            if (!searchBoxRef.current?.contains(event.relatedTarget as Node | null)) {
              setSearchFocused(false);
            }
          }}
        >
          <Search
            aria-hidden="true"
            size={18}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <input
            id="browse-search-input"
            aria-label="Search listings"
            type="search"
            role="searchbox"
            value={options.query}
            onFocus={() => setSearchFocused(true)}
            onChange={(event) =>
              setOptions({ ...options, query: event.target.value.slice(0, 120) })
            }
            onKeyDown={(event) => {
              if (event.key === "Escape") setSearchFocused(false);
            }}
            placeholder="Search items, descriptions, or meet-up places"
            className="browse-search-input"
          />
          {options.query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setOptions({ ...options, query: "" })}
              className="absolute right-1 top-1/2 grid h-11 w-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground sm:right-1.5 sm:h-9 sm:w-9"
            >
              <X aria-hidden="true" size={16} />
            </button>
          )}
          {searchFocused && recentSearches.length > 0 ? (
            <div className="absolute left-0 right-0 top-full z-20 mt-2 rounded-xl border border-border bg-card p-2 text-card-foreground shadow-lg">
              <div className="flex items-center justify-between px-2 py-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <span>Recent searches</span>
                <button
                  type="button"
                  className="inline-flex min-h-9 cursor-pointer items-center px-2 normal-case tracking-normal hover:text-foreground"
                  onClick={() => {
                    setRecentSearches([]);
                    if (window.localStorage) window.localStorage.removeItem(RECENT_SEARCHES_KEY);
                  }}
                >
                  Clear
                </button>
              </div>
              {recentSearches.map((search) => (
                <button
                  type="button"
                  key={search}
                  className="flex min-h-11 w-full cursor-pointer items-center rounded-lg px-2.5 py-2 text-left text-sm transition-colors hover:bg-accent hover:text-accent-foreground sm:min-h-9"
                  onClick={() => {
                    setOptions({ ...options, query: search });
                    setSearchFocused(false);
                  }}
                >
                  {search}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </form>
      <FilterRail
        category={options.category}
        condition={options.condition}
        sort={options.sort}
        availableOnly={Boolean(options.availableOnly)}
        minPrice={options.minPrice ?? null}
        maxPrice={options.maxPrice ?? null}
        school={options.school ?? "all"}
        itemTypes={options.itemTypes ?? []}
        schools={schools}
        onCategoryChange={(category) => setOptions({ ...options, category })}
        onConditionChange={(condition) => setOptions({ ...options, condition })}
        onSortChange={(sort) => setOptions({ ...options, sort })}
        onAvailableOnlyChange={(availableOnly) => setOptions({ ...options, availableOnly })}
        onMinPriceChange={(minPrice) => setOptions({ ...options, minPrice })}
        onMaxPriceChange={(maxPrice) => setOptions({ ...options, maxPrice })}
        onSchoolChange={(school) => setOptions({ ...options, school })}
        onItemTypesChange={(itemTypes) => setOptions({ ...options, itemTypes })}
        onReset={() =>
          setOptions({
            ...options,
            query: "",
            category: "all",
            condition: "all",
            sort: "recommended",
            availableOnly: false,
            minPrice: null,
            maxPrice: null,
            school: "all",
            itemTypes: [],
          })
        }
      />
      {(options.category !== "all" ||
        options.condition !== "all" ||
        options.availableOnly ||
        options.minPrice !== null ||
        options.maxPrice !== null ||
        (options.school && options.school !== "all") ||
        (options.itemTypes?.length ?? 0) > 0) ? (
        <div className="browse-active-filters" aria-label="Active filters">
          {options.category !== "all" ? (
            <button
              type="button"
              className="browse-active-chip"
              onClick={() => setOptions({ ...options, category: "all" })}
            >
              <span>{options.category}</span>
              <X size={14} aria-hidden="true" />
              <span className="sr-only">Remove category filter</span>
            </button>
          ) : null}
          {options.condition !== "all" ? (
            <button
              type="button"
              className="browse-active-chip"
              onClick={() => setOptions({ ...options, condition: "all" })}
            >
              <span>{options.condition}</span>
              <X size={14} aria-hidden="true" />
              <span className="sr-only">Remove condition filter</span>
            </button>
          ) : null}
          {options.availableOnly ? (
            <button
              type="button"
              className="browse-active-chip"
              onClick={() => setOptions({ ...options, availableOnly: false })}
            >
              <span>Available only</span>
              <X size={14} aria-hidden="true" />
              <span className="sr-only">Remove available only filter</span>
            </button>
          ) : null}
          {options.minPrice !== null ? (
            <button
              type="button"
              className="browse-active-chip"
              onClick={() => setOptions({ ...options, minPrice: null })}
            >
              <span>Min ₱{options.minPrice}</span>
              <X size={14} aria-hidden="true" />
              <span className="sr-only">Remove minimum price filter</span>
            </button>
          ) : null}
          {options.maxPrice !== null ? (
            <button
              type="button"
              className="browse-active-chip"
              onClick={() => setOptions({ ...options, maxPrice: null })}
            >
              <span>Max ₱{options.maxPrice}</span>
              <X size={14} aria-hidden="true" />
              <span className="sr-only">Remove maximum price filter</span>
            </button>
          ) : null}
          {options.school && options.school !== "all" ? (
            <button
              type="button"
              className="browse-active-chip"
              onClick={() => setOptions({ ...options, school: "all" })}
            >
              <span>{options.school}</span>
              <X size={14} aria-hidden="true" />
              <span className="sr-only">Remove school filter</span>
            </button>
          ) : null}
          {(options.itemTypes ?? []).map((itemType) => (
            <button
              key={itemType}
              type="button"
              className="browse-active-chip"
              onClick={() =>
                setOptions({
                  ...options,
                  itemTypes: (options.itemTypes ?? []).filter((item) => item !== itemType),
                })
              }
            >
              <span>{itemType}</span>
              <X size={14} aria-hidden="true" />
              <span className="sr-only">Remove {itemType} filter</span>
            </button>
          ))}
        </div>
      ) : null}
      <div className="catalog-bar browse-catalog-bar">
        <div>
          <h2>
            {options.query.trim()
              ? `Results for “${options.query.trim()}”`
              : options.category !== "all"
                ? options.category
                : "Recently listed"}
          </h2>
          <span aria-live="polite">
            {results.length} {results.length === 1 ? "item" : "items"}
          </span>
        </div>
      </div>
      {stale && (
        <p
          role="status"
          className="mb-4 inline-flex items-center rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground"
        >
          Showing saved results while refreshing.
        </p>
      )}
      {loading ? (
        <div
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
          role="status"
          aria-busy="true"
        >
          <span className="sr-only">Loading listings…</span>
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="overflow-hidden rounded-2xl border bg-card" aria-hidden="true">
              <div className="aspect-[4/3] animate-pulse bg-muted" />
              <div className="space-y-3 p-4">
                <div className="h-4 w-3/4 animate-pulse rounded bg-muted" />
                <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
                <div className="h-3 w-1/3 animate-pulse rounded bg-muted" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div
          role="alert"
          className="rounded-2xl border border-destructive/40 bg-card p-6 text-center text-card-foreground"
        >
          <p className="font-semibold">Could not load listings. {error}</p>
          <Button
            type="button"
            className="mt-3 rounded-full"
            onClick={() => {
              if (loadListings) fetchListings();
              else window.location.reload();
            }}
          >
            Retry
          </Button>
        </div>
      ) : results.length ? (
        <>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visibleResults.map((listing) => (
              <ListingCard
                key={listing.id}
                listing={listing as Listing}
                seller={listing.seller_id ? sellers[listing.seller_id]?.name : undefined}
                onAddToCart={() => void addToCart(listing as Listing)}
              />
            ))}
          </div>
          {hasMore ? (
            <div className="flex justify-center pt-6">
              <Button
                type="button"
                variant="outline"
                className="rounded-full px-6"
                onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
              >
                Show more listings
              </Button>
            </div>
          ) : null}
        </>
      ) : (
        <section className="rounded-2xl border border-dashed border-border bg-card/65 p-10 text-center">
          <h3 className="text-lg font-semibold">No listings match your search</h3>
          <p className="mt-2 text-muted-foreground">Try another search or clear your filters.</p>
          <Button
            type="button"
            variant="outline"
            className="mt-4 rounded-full"
            onClick={() =>
              setOptions({
                query: "",
                category: "all",
                condition: "all",
                sort: "recommended",
                availableOnly: false,
                minPrice: null,
                maxPrice: null,
                school: "all",
                itemTypes: [],
              })
            }
          >
            Clear filters
          </Button>
        </section>
      )}
    </div>
  );
}

const loadBrowseListings = () => camfleaApi.browseListings();

export function BrowseMarketplacePage() {
  return <BrowsePage loadListings={loadBrowseListings} />;
}
