import { useEffect, useMemo, useState } from "react";
import {
  BadgeCheck,
  Calendar,
  Eye,
  MapPin,
  Package,
  Pin,
  Search,
  Trash2,
  UserRound,
  X,
} from "lucide-react";

import { ConfirmAction } from "@/components/feedback/confirm-action";
import { StatusPill } from "@/components/feedback/status-pill";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { AdminListing, AdminUser } from "@/features/admin/workspace/admin-dashboard-data";
import { AdminListingPreview } from "@/features/admin/listings/admin-listing-preview";
import { formatListingPrice } from "@/features/listings/format-listing-price";
import { resolvePhotoUrls } from "@/lib/camflea-api";

type AdminItemAction = (action: () => Promise<unknown>, successMessage?: string) => Promise<void>;
type SetListingFlags = (input: {
  listingId: string;
  isPinned: boolean;
  isVerified: boolean;
}) => Promise<{ success: boolean }>;
type DeleteListing = (input: {
  listingId: string;
  reason?: string;
}) => Promise<{ success: boolean }>;

type ItemSort = "newest" | "oldest" | "price-asc" | "price-desc";
type FlagFilter = "all" | "pinned" | "verified" | "unverified";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-PH", { dateStyle: "medium" }).format(new Date(value));
}

function numericPrice(listing: AdminListing) {
  return listing.price ?? listing.price_min ?? listing.price_max ?? null;
}

export function AdminItemManagement({
  listings,
  users = [],
  onAction,
  setListingFlags,
  deleteListing,
}: {
  listings: AdminListing[];
  users?: AdminUser[];
  onAction: AdminItemAction;
  setListingFlags: SetListingFlags;
  deleteListing: DeleteListing;
}) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [category, setCategory] = useState("all");
  const [flagFilter, setFlagFilter] = useState<FlagFilter>("all");
  const [sortBy, setSortBy] = useState<ItemSort>("newest");
  const [selectedListing, setSelectedListing] = useState<AdminListing | null>(null);
  const [thumbnailMap, setThumbnailMap] = useState<Record<string, string | null>>({});

  const sellerMap = useMemo(
    () =>
      new Map(
        users.map((u) => [
          u.user_id,
          { name: `${u.first_name} ${u.last_name}`.trim(), school: u.school },
        ]),
      ),
    [users],
  );

  const firstPhotosKey = useMemo(
    () =>
      listings
        .map((l) => l.photos[0] ?? "")
        .filter(Boolean)
        .join("|"),
    [listings],
  );

  useEffect(() => {
    let active = true;
    const firstPhotos = [
      ...new Set(listings.map((l) => l.photos[0]).filter((p): p is string => Boolean(p))),
    ];
    if (!firstPhotos.length) {
      setThumbnailMap({});
      return () => {
        active = false;
      };
    }

    void resolvePhotoUrls(firstPhotos)
      .then((resolved) => {
        if (!active) return;
        const next: Record<string, string | null> = {};
        firstPhotos.forEach((path, index) => {
          next[path] = resolved[index] ?? null;
        });
        setThumbnailMap(next);
      })
      .catch(() => {
        if (active) setThumbnailMap({});
      });

    return () => {
      active = false;
    };
  }, [firstPhotosKey, listings]);

  const categories = useMemo(
    () => [...new Set(listings.map((listing) => listing.category))].sort(),
    [listings],
  );

  const counts = useMemo(
    () => ({
      all: listings.length,
      available: listings.filter((l) => l.status === "available").length,
      reserved: listings.filter((l) => l.status === "reserved").length,
      sold: listings.filter((l) => l.status === "sold").length,
      pinned: listings.filter((l) => l.is_pinned).length,
      verified: listings.filter((l) => l.is_verified).length,
    }),
    [listings],
  );

  const visibleListings = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = listings.filter((listing) => {
      const seller = sellerMap.get(listing.seller_id);
      const haystack = `${listing.title} ${listing.description} ${listing.category} ${listing.meeting_place} ${seller?.name ?? ""}`.toLowerCase();
      const matchesFlag =
        flagFilter === "all" ||
        (flagFilter === "pinned" && listing.is_pinned) ||
        (flagFilter === "verified" && listing.is_verified) ||
        (flagFilter === "unverified" && !listing.is_verified);

      return (
        (!query || haystack.includes(query)) &&
        (status === "all" || listing.status === status) &&
        (category === "all" || listing.category === category) &&
        matchesFlag
      );
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "oldest") {
        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      }
      if (sortBy === "price-asc" || sortBy === "price-desc") {
        const priceA = numericPrice(a);
        const priceB = numericPrice(b);
        if (priceA === null && priceB === null) return 0;
        if (priceA === null) return 1;
        if (priceB === null) return -1;
        return sortBy === "price-asc" ? priceA - priceB : priceB - priceA;
      }
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }, [listings, sellerMap, search, status, category, flagFilter, sortBy]);

  const hasFilters =
    Boolean(search.trim()) || status !== "all" || category !== "all" || flagFilter !== "all";

  const selectedSeller = selectedListing ? sellerMap.get(selectedListing.seller_id) : undefined;

  return (
    <section className="admin-table-section" aria-labelledby="item-management-heading">
      <div className="admin-section-heading">
        <div>
          <p className="eyebrow">MARKETPLACE INVENTORY</p>
          <h2 id="item-management-heading">Post &amp; item management</h2>
          <p>Review marketplace inventory, feature trusted posts, and remove unsafe listings.</p>
        </div>
        <div className="admin-count-badge" aria-live="polite">
          Showing <strong>{visibleListings.length}</strong> of <strong>{listings.length}</strong>
        </div>
      </div>

      <div className="admin-toolbar">
        <div className="admin-chip-strip" role="group" aria-label="Quick inventory filters">
          {(
            [
              { id: "all", label: "All items", count: counts.all },
              { id: "available", label: "Available", count: counts.available },
              { id: "reserved", label: "Reserved", count: counts.reserved },
              { id: "sold", label: "Sold", count: counts.sold },
            ] as const
          ).map((chip) => {
            const active = status === chip.id && flagFilter === "all";
            return (
              <button
                key={chip.id}
                type="button"
                className={`admin-filter-chip${active ? " is-active" : ""}`}
                aria-pressed={active}
                onClick={() => {
                  setStatus(chip.id);
                  setFlagFilter("all");
                }}
              >
                <span>{chip.label}</span>
                <span className="admin-filter-chip-count">{chip.count}</span>
              </button>
            );
          })}
          <button
            type="button"
            className={`admin-filter-chip${flagFilter === "pinned" ? " is-active" : ""}`}
            aria-pressed={flagFilter === "pinned"}
            onClick={() => setFlagFilter((curr) => (curr === "pinned" ? "all" : "pinned"))}
          >
            <Pin aria-hidden="true" size={12} />
            <span>Pinned</span>
            <span className="admin-filter-chip-count">{counts.pinned}</span>
          </button>
          <button
            type="button"
            className={`admin-filter-chip${flagFilter === "verified" ? " is-active" : ""}`}
            aria-pressed={flagFilter === "verified"}
            onClick={() => setFlagFilter((curr) => (curr === "verified" ? "all" : "verified"))}
          >
            <BadgeCheck aria-hidden="true" size={13} />
            <span>Verified</span>
            <span className="admin-filter-chip-count">{counts.verified}</span>
          </button>
        </div>

        <div className="admin-filter-row admin-filter-row-items">
          <Label>
            Search items
            <div className="admin-search-input-wrap">
              <Search aria-hidden="true" className="admin-search-icon" />
              <Input
                aria-label="Search items"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Title, description, seller, or meet-up"
                className="admin-search-input"
              />
              {search ? (
                <button
                  type="button"
                  aria-label="Clear item search"
                  className="admin-search-clear"
                  onClick={() => setSearch("")}
                >
                  <X aria-hidden="true" size={14} />
                </button>
              ) : null}
            </div>
          </Label>
          <Label>
            Status
            <select
              aria-label="Filter items by status"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              <option value="all">All statuses</option>
              <option value="available">Available</option>
              <option value="reserved">Reserved</option>
              <option value="sold">Sold</option>
            </select>
          </Label>
          <Label>
            Category
            <select
              aria-label="Filter items by category"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            >
              <option value="all">All categories</option>
              {categories.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </Label>
          <Label>
            Flags
            <select
              aria-label="Filter items by moderation flags"
              value={flagFilter}
              onChange={(event) => setFlagFilter(event.target.value as FlagFilter)}
            >
              <option value="all">All flags</option>
              <option value="pinned">Pinned only</option>
              <option value="verified">Verified only</option>
              <option value="unverified">Unverified only</option>
            </select>
          </Label>
          <Label>
            Sort by
            <select
              aria-label="Sort items"
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value as ItemSort)}
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
            </select>
          </Label>
        </div>

        {hasFilters ? (
          <div className="admin-active-filters-bar">
            <span>
              Filtered results: <strong>{visibleListings.length}</strong>{" "}
              {visibleListings.length === 1 ? "listing" : "listings"}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearch("");
                setStatus("all");
                setCategory("all");
                setFlagFilter("all");
              }}
            >
              Reset filters
            </Button>
          </div>
        ) : null}
      </div>

      <div className="admin-record-list">
        {visibleListings.length ? (
          visibleListings.map((listing) => {
            const firstPhoto = listing.photos[0];
            const thumbUrl = firstPhoto ? thumbnailMap[firstPhoto] ?? null : null;
            const seller = sellerMap.get(listing.seller_id);
            return (
              <ItemRecord
                key={listing.id}
                listing={listing}
                thumbUrl={thumbUrl}
                sellerName={seller?.name}
                sellerSchool={seller?.school ?? null}
                onAction={onAction}
                setListingFlags={setListingFlags}
                deleteListing={deleteListing}
                onView={setSelectedListing}
              />
            );
          })
        ) : (
          <Card className="admin-empty-card">No listings match these filters.</Card>
        )}
      </div>

      <AdminListingPreview
        listing={selectedListing}
        sellerName={selectedSeller?.name}
        sellerSchool={selectedSeller?.school ?? null}
        onClose={() => setSelectedListing(null)}
      />
    </section>
  );
}

function ItemRecord({
  listing,
  thumbUrl,
  sellerName,
  sellerSchool,
  onAction,
  setListingFlags,
  deleteListing,
  onView,
}: {
  listing: AdminListing;
  thumbUrl: string | null;
  sellerName?: string | undefined;
  sellerSchool?: string | null | undefined;
  onAction: AdminItemAction;
  setListingFlags: SetListingFlags;
  deleteListing: DeleteListing;
  onView: (listing: AdminListing) => void;
}) {
  return (
    <Card className={`admin-item-card${listing.is_pinned ? " is-pinned" : ""}`}>
      <div className="admin-item-main">
        <button
          type="button"
          className="admin-item-thumb"
          onClick={() => onView(listing)}
          aria-label={`Preview ${listing.title}`}
        >
          {thumbUrl ? (
            <img src={thumbUrl} alt="" />
          ) : (
            <Package aria-hidden="true" size={24} className="text-muted-foreground" />
          )}
          {listing.photos.length > 1 ? (
            <span className="admin-item-photo-count">{listing.photos.length}</span>
          ) : null}
        </button>

        <div className="admin-item-body">
          <div className="admin-item-title-row">
            <strong>{listing.title}</strong>
            <span className="admin-item-price">{formatListingPrice(listing)}</span>
          </div>

          <div className="admin-item-badges">
            <StatusPill status={listing.status} label={listing.status} />
            <span className="admin-meta-tag">{listing.category}</span>
            <span className="admin-meta-tag">{listing.condition}</span>
            {listing.is_pinned ? (
              <span className="admin-flag-badge admin-flag-badge-pinned">
                <Pin aria-hidden="true" size={11} />
                Pinned
              </span>
            ) : null}
            {listing.is_verified ? (
              <span className="admin-flag-badge admin-flag-badge-verified">
                <BadgeCheck aria-hidden="true" size={12} />
                Verified
              </span>
            ) : null}
          </div>

          {listing.description ? (
            <p className="admin-item-excerpt">{listing.description}</p>
          ) : null}

          <div className="admin-item-meta-line">
            {sellerName ? (
              <span>
                <UserRound aria-hidden="true" size={13} />
                {sellerName}
                {sellerSchool ? ` · ${sellerSchool}` : ""}
              </span>
            ) : null}
            <span>
              <MapPin aria-hidden="true" size={13} />
              {listing.meeting_place}
            </span>
            <span>
              <Calendar aria-hidden="true" size={13} />
              {formatDate(listing.created_at)}
            </span>
          </div>
        </div>
      </div>

      <div className="admin-record-actions">
        <Button type="button" variant="outline" size="sm" onClick={() => onView(listing)}>
          <Eye aria-hidden="true" /> View listing
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className={listing.is_pinned ? "admin-btn-active-flag" : undefined}
          onClick={() =>
            void onAction(
              () =>
                setListingFlags({
                  listingId: listing.id,
                  isPinned: !listing.is_pinned,
                  isVerified: listing.is_verified,
                }),
              listing.is_pinned ? "Listing unpinned." : "Listing pinned.",
            )
          }
        >
          <Pin aria-hidden="true" /> {listing.is_pinned ? "Unpin" : "Pin"}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className={listing.is_verified ? "admin-btn-active-flag" : undefined}
          onClick={() =>
            void onAction(
              () =>
                setListingFlags({
                  listingId: listing.id,
                  isPinned: listing.is_pinned,
                  isVerified: !listing.is_verified,
                }),
              listing.is_verified ? "Verification removed." : "Listing verified.",
            )
          }
        >
          <BadgeCheck aria-hidden="true" /> {listing.is_verified ? "Unverify" : "Verify"}
        </Button>
        <ConfirmAction
          description={`Remove "${listing.title}"? This deletes the listing for everyone.`}
          confirmLabel="Remove listing"
          reasonLabel="Optional removal reason"
          onConfirm={(reason) =>
            onAction(
              () =>
                deleteListing({
                  listingId: listing.id,
                  reason: reason || "Removed by administrator",
                }),
              "Listing removed.",
            )
          }
        >
          <Button type="button" variant="outline" size="sm" className="admin-btn-ban">
            <Trash2 aria-hidden="true" /> Remove
          </Button>
        </ConfirmAction>
      </div>
    </Card>
  );
}
