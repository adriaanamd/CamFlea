import type { BrowseOptions } from "@/features/browse/search/filter-listings";

export const RECENT_SEARCHES_KEY = "camflea.recent-searches";
export const BROWSE_FILTERS_KEY = "camflea.browse-filters";

export function readRecentSearches() {
  if (typeof window === "undefined") return [];
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(RECENT_SEARCHES_KEY) ?? "[]");
    return Array.isArray(value)
      ? value.filter((item): item is string => typeof item === "string").slice(0, 5)
      : [];
  } catch {
    return [];
  }
}

export function readStoredFilters(): Partial<BrowseOptions> {
  if (typeof window === "undefined") return {};
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(BROWSE_FILTERS_KEY) ?? "{}");
    if (!value || typeof value !== "object") return {};
    const stored = value as Record<string, unknown>;
    return {
      query: typeof stored["query"] === "string" ? stored["query"].slice(0, 120) : "",
      category: typeof stored["category"] === "string" ? stored["category"] : "all",
      condition: typeof stored["condition"] === "string" ? stored["condition"] : "all",
      sort:
        stored["sort"] === "newest" ||
        stored["sort"] === "price-low" ||
        stored["sort"] === "price-high"
          ? stored["sort"]
          : stored["sort"] === "recommended"
            ? stored["sort"]
            : "recommended",
      availableOnly: stored["availableOnly"] === true,
      minPrice:
        typeof stored["minPrice"] === "number" && Number.isFinite(stored["minPrice"])
          ? stored["minPrice"]
          : null,
      maxPrice:
        typeof stored["maxPrice"] === "number" && Number.isFinite(stored["maxPrice"])
          ? stored["maxPrice"]
          : null,
      school: typeof stored["school"] === "string" ? stored["school"] : "all",
      itemTypes: Array.isArray(stored["itemTypes"])
        ? stored["itemTypes"].filter((item): item is string => typeof item === "string").slice(0, 7)
        : [],
    };
  } catch {
    return {};
  }
}
