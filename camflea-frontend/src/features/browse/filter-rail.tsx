import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { browseCategories, browseConditions } from "@/features/browse/domain";

const categoryLabel = (value: string) => (value === "all" ? "All items" : value);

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
}: {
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
  onAvailableOnlyChange?: (value: boolean) => void;
  onMinPriceChange?: (value: number | null) => void;
  onMaxPriceChange?: (value: number | null) => void;
  onSchoolChange?: (value: string) => void;
  onItemTypesChange?: (value: string[]) => void;
  onReset: () => void;
}) {
  const hasActiveFilters =
    category !== "all" ||
    condition !== "all" ||
    availableOnly ||
    minPrice !== null ||
    maxPrice !== null ||
    school !== "all" ||
    itemTypes.length > 0;
  return (
    <section aria-label="Listing filters" className="filter-rail">
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2" aria-label="Categories">
        {["all", ...browseCategories].map((value) => (
          <Button
            key={value}
            type="button"
            size="sm"
            variant={category === value ? "default" : "outline"}
            aria-pressed={category === value}
            onClick={() => onCategoryChange(value)}
            className="shrink-0 rounded-full"
          >
            {categoryLabel(value)}
          </Button>
        ))}
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <div className="grid gap-1.5">
          <Label htmlFor="browse-condition">Condition</Label>
          <select
            id="browse-condition"
            value={condition}
            onChange={(event) => onConditionChange(event.target.value)}
            className="h-9 rounded-md border bg-background px-3 text-sm"
          >
            <option value="all">All conditions</option>
            {browseConditions.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="browse-sort">Sort by</Label>
          <select
            id="browse-sort"
            value={sort}
            onChange={(event) => onSortChange(event.target.value as typeof sort)}
            className="h-9 rounded-md border bg-background px-3 text-sm"
          >
            <option value="recommended">Recommended for you</option>
            <option value="newest">Newest first</option>
            <option value="price-low">Price: low to high</option>
            <option value="price-high">Price: high to low</option>
          </select>
        </div>
        {onAvailableOnlyChange && (
          <label className="!flex !min-w-0 cursor-pointer !flex-row items-center gap-2 self-center pt-4 text-sm">
            <input
              type="checkbox"
              className="!min-h-0 h-4 w-4 accent-[var(--cf-green)]"
              checked={availableOnly}
              onChange={(event) => onAvailableOnlyChange(event.target.checked)}
            />
            Available only
          </label>
        )}
        {onMinPriceChange && onMaxPriceChange ? (
          <div className="grid gap-1.5">
            <span className="text-sm font-medium">Price range</span>
            <div className="flex items-center gap-2">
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
                className="h-9 w-24 rounded-md border bg-background px-2 text-sm"
              />
              <span aria-hidden="true" className="text-muted-foreground">
                –
              </span>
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
                className="h-9 w-24 rounded-md border bg-background px-2 text-sm"
              />
            </div>
          </div>
        ) : null}
        {onSchoolChange && schools.length > 0 ? (
          <div className="grid gap-1.5">
            <Label htmlFor="browse-school">School</Label>
            <select
              id="browse-school"
              value={school}
              onChange={(event) => onSchoolChange(event.target.value)}
              className="h-9 rounded-md border bg-background px-3 text-sm"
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
        {onItemTypesChange ? (
          <details className="grid min-w-56 gap-1.5 self-end rounded-md border bg-background px-3 py-1.5 text-sm">
            <summary className="cursor-pointer font-medium">
              Item types{itemTypes.length ? ` (${itemTypes.length})` : ""}
            </summary>
            <div className="grid gap-2 pb-1 pt-2">
              {browseCategories.map((value) => (
                <label key={value} className="flex items-center gap-2">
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
        <Button type="button" variant="ghost" onClick={onReset} disabled={!hasActiveFilters}>
          Reset filters
        </Button>
      </div>
    </section>
  );
}
