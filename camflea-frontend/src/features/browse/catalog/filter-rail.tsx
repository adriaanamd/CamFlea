import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { browseCategories, browseConditions } from "@/features/browse/search/filter-listings";

const categoryLabel = (value: string) => (value === "all" ? "All items" : value);

type FilterRailProps = {
  category: string;
  condition: string;
  sort: "recommended" | "newest" | "price-low" | "price-high";
  availableOnly?: boolean;
  minPrice?: number | null;
  maxPrice?: number | null;
  school?: string;
  itemTypes?: string[];
  schools?: string[];
  onCategoryChange: (value: string) => void;
  onConditionChange: (value: string) => void;
  onSortChange: (value: "recommended" | "newest" | "price-low" | "price-high") => void;
  onAvailableOnlyChange?: ((value: boolean) => void) | undefined;
  onMinPriceChange?: ((value: number | null) => void) | undefined;
  onMaxPriceChange?: ((value: number | null) => void) | undefined;
  onSchoolChange?: ((value: string) => void) | undefined;
  onItemTypesChange?: ((value: string[]) => void) | undefined;
  onReset: () => void;
  onClose?: () => void;
};

function FilterControls({
  category,
  condition,
  sort,
  availableOnly = false,
  minPrice = null,
  maxPrice = null,
  school = "all",
  itemTypes = [],
  schools = [],
  onCategoryChange,
  onConditionChange,
  onSortChange,
  onAvailableOnlyChange,
  onMinPriceChange,
  onMaxPriceChange,
  onSchoolChange,
  onItemTypesChange,
  onReset,
  onClose,
}: FilterRailProps) {
  const hasActiveFilters =
    category !== "all" ||
    condition !== "all" ||
    availableOnly ||
    minPrice !== null ||
    maxPrice !== null ||
    school !== "all" ||
    itemTypes.length > 0;

  return (
    <div className="filter-rail-controls">
      <div className="filter-rail-section filter-category-section">
        <span className="filter-rail-section-label">Category</span>
        <div className="filter-category-list" aria-label="Categories">
          {["all", ...browseCategories].map((value) => (
            <Button
              key={value}
              type="button"
              size="sm"
              variant={category === value ? "default" : "outline"}
              aria-pressed={category === value}
              onClick={() => onCategoryChange(value)}
              className="filter-category-button"
            >
              {categoryLabel(value)}
            </Button>
          ))}
        </div>
      </div>

      <div className="filter-rail-section filter-field-stack">
        <div className="filter-field">
          <Label htmlFor="browse-filter-condition">Condition</Label>
          <select
            id="browse-filter-condition"
            value={condition}
            onChange={(event) => onConditionChange(event.target.value)}
          >
            <option value="all">All conditions</option>
            {browseConditions.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-field">
          <Label htmlFor="browse-filter-sort">Sort by</Label>
          <select
            id="browse-filter-sort"
            value={sort}
            onChange={(event) => onSortChange(event.target.value as typeof sort)}
          >
            <option value="recommended">Recommended for you</option>
            <option value="newest">Newest first</option>
            <option value="price-low">Price: low to high</option>
            <option value="price-high">Price: high to low</option>
          </select>
        </div>

        {onSchoolChange && schools.length > 0 ? (
          <div className="filter-field">
            <Label htmlFor="browse-filter-school">School</Label>
            <select
              id="browse-filter-school"
              value={school}
              onChange={(event) => onSchoolChange(event.target.value)}
            >
              <option value="all">All schools</option>
              {schools.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </div>
        ) : null}
      </div>

      <div className="filter-rail-options">
        {onAvailableOnlyChange ? (
          <label className="filter-check-row">
            <input
              type="checkbox"
              checked={availableOnly}
              onChange={(event) => onAvailableOnlyChange(event.target.checked)}
            />
            <span>Available only</span>
          </label>
        ) : null}

        {onMinPriceChange && onMaxPriceChange ? (
          <div className="filter-rail-section filter-field">
            <span className="filter-rail-section-label">Price range</span>
            <div className="filter-price-range">
              <input
                aria-label="Minimum price"
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
                value={minPrice ?? ""}
                onChange={(event) => {
                  const value = event.target.value;
                  onMinPriceChange(value === "" ? null : Math.max(0, Number(value)));
                }}
                placeholder="Min"
              />
              <span aria-hidden="true">to</span>
              <input
                aria-label="Maximum price"
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
                value={maxPrice ?? ""}
                onChange={(event) => {
                  const value = event.target.value;
                  onMaxPriceChange(value === "" ? null : Math.max(0, Number(value)));
                }}
                placeholder="Max"
              />
            </div>
          </div>
        ) : null}
      </div>

      {onItemTypesChange ? (
        <details className="filter-item-types">
          <summary>
            <span>Item types</span>
            {itemTypes.length > 0 ? <span>{itemTypes.length} selected</span> : null}
          </summary>
          <div className="filter-item-types-list">
            {browseCategories.map((value) => (
              <label key={value} className="filter-check-row">
                <input
                  type="checkbox"
                  checked={itemTypes.includes(value)}
                  onChange={(event) => {
                    const next = event.target.checked
                      ? [...itemTypes, value]
                      : itemTypes.filter((item) => item !== value);
                    onItemTypesChange(next);
                  }}
                />
                <span>{value}</span>
              </label>
            ))}
          </div>
        </details>
      ) : null}

      <div className="filter-rail-footer">
        <Button type="button" variant="ghost" onClick={onReset} disabled={!hasActiveFilters}>
          Reset filters
        </Button>
        {onClose ? (
          <Button type="button" className="filter-rail-apply" onClick={onClose}>
            Done
          </Button>
        ) : null}
      </div>
    </div>
  );
}

export function FilterRail({
  category,
  condition,
  sort,
  availableOnly = false,
  minPrice = null,
  maxPrice = null,
  school = "all",
  itemTypes = [],
  schools = [],
  onCategoryChange,
  onConditionChange,
  onSortChange,
  onAvailableOnlyChange,
  onMinPriceChange,
  onMaxPriceChange,
  onSchoolChange,
  onItemTypesChange,
  onReset,
  onClose,
}: FilterRailProps) {
  const [expanded, setExpanded] = useState(false);
  const activeFilterCount = [
    category !== "all",
    condition !== "all",
    availableOnly,
    minPrice !== null,
    maxPrice !== null,
    school !== "all",
    itemTypes.length > 0,
  ].filter(Boolean).length;

  return (
    <section
      className={`filter-rail${expanded ? " is-expanded" : ""}`}
      aria-label="Listing filters"
    >
      <div className="filter-rail-navbar">
        <div className="filter-rail-navbar-title">
          <SlidersHorizontal aria-hidden="true" size={18} />
          <strong>Filters</strong>
          <span className="filter-rail-navbar-summary">
            {activeFilterCount > 0
              ? `${activeFilterCount} ${activeFilterCount === 1 ? "filter" : "filters"} applied`
              : "All listings"}
          </span>
        </div>
        <Button
          type="button"
          variant="outline"
          className="filter-rail-toggle"
          aria-expanded={expanded}
          aria-controls="browse-filter-panel"
          onClick={() => setExpanded((value) => !value)}
        >
          {expanded ? "Hide filters" : "Show filters"}
          {activeFilterCount > 0 ? (
            <span className="filter-count" aria-label={`${activeFilterCount} filters applied`}>
              {activeFilterCount}
            </span>
          ) : null}
          <ChevronDown aria-hidden="true" className="filter-rail-chevron" size={16} />
        </Button>
      </div>

      <div id="browse-filter-panel" className="filter-rail-panel" hidden={!expanded}>
        <FilterControls
          category={category}
          condition={condition}
          sort={sort}
          availableOnly={availableOnly}
          minPrice={minPrice}
          maxPrice={maxPrice}
          school={school}
          itemTypes={itemTypes}
          schools={schools}
          onCategoryChange={onCategoryChange}
          onConditionChange={onConditionChange}
          onSortChange={onSortChange}
          onAvailableOnlyChange={onAvailableOnlyChange}
          onMinPriceChange={onMinPriceChange}
          onMaxPriceChange={onMaxPriceChange}
          onSchoolChange={onSchoolChange}
          onItemTypesChange={onItemTypesChange}
          onReset={onReset}
          onClose={() => setExpanded(false)}
        />
      </div>
    </section>
  );
}
