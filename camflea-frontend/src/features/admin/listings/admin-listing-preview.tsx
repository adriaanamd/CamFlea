import { useEffect, useState } from "react";
import { BadgeCheck, Calendar, MapPin, Package, Pin, UserRound } from "lucide-react";

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { StatusPill } from "@/components/feedback/status-pill";
import { formatListingPrice } from "@/features/listings/format-listing-price";
import type { AdminListing } from "@/features/admin/workspace/admin-dashboard-data";
import { resolvePhotoUrls } from "@/lib/camflea-api";

export function AdminListingPreview({
  listing,
  sellerName,
  sellerSchool,
  onClose,
}: {
  listing: AdminListing | null;
  sellerName?: string | undefined;
  sellerSchool?: string | null | undefined;
  onClose: () => void;
}) {
  const [selectedPhoto, setSelectedPhoto] = useState(0);
  const [photoUrls, setPhotoUrls] = useState<(string | null)[]>([]);
  useEffect(() => {
    let active = true;
    setSelectedPhoto(0);
    if (!listing) {
      setPhotoUrls([]);
      return () => {
        active = false;
      };
    }
    void resolvePhotoUrls(listing.photos).then((urls) => {
      if (active) setPhotoUrls(urls);
    });
    return () => {
      active = false;
    };
  }, [listing]);
  const selectedPhotoUrl = photoUrls[selectedPhoto] ?? null;

  return (
    <Dialog open={listing !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent aria-modal="true" className="admin-listing-preview max-w-4xl">
        {listing ? (
          <>
            <DialogHeader>
              <div className="flex flex-wrap items-center gap-2 pr-8">
                <DialogTitle className="font-display text-2xl">{listing.title}</DialogTitle>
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
              <DialogDescription>Listing preview</DialogDescription>
            </DialogHeader>
            <div className="admin-listing-preview-layout">
              <div className="admin-listing-preview-gallery">
                <div className="admin-listing-preview-stage">
                  {selectedPhotoUrl ? (
                    <img
                      className="admin-listing-preview-main-image"
                      src={selectedPhotoUrl}
                      alt={`${listing.title} photo ${selectedPhoto + 1}`}
                    />
                  ) : (
                    <div className="admin-listing-preview-placeholder">
                      <Package aria-hidden="true" size={28} />
                      <span>
                        {listing.photos.length > 0 ? "Loading photos…" : "No photos available"}
                      </span>
                    </div>
                  )}
                  {listing.photos.length > 1 ? (
                    <span className="admin-listing-preview-counter">
                      {selectedPhoto + 1} / {listing.photos.length}
                    </span>
                  ) : null}
                </div>
                {listing.photos.length > 0 ? (
                  <div className="admin-listing-preview-thumbnails">
                    {listing.photos.map((photo, index) => (
                      <button
                        key={photo}
                        type="button"
                        className="admin-listing-preview-thumbnail"
                        aria-label={`Show photo ${index + 1}`}
                        aria-pressed={selectedPhoto === index}
                        onClick={() => setSelectedPhoto(index)}
                      >
                        {photoUrls[index] ? (
                          <img src={photoUrls[index] ?? undefined} alt="" />
                        ) : (
                          <span aria-hidden="true">Loading</span>
                        )}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
              <div className="admin-listing-preview-details">
                <div className="admin-listing-preview-tags">
                  <span className="admin-meta-tag">{listing.category}</span>
                  <span className="admin-meta-tag">{listing.condition}</span>
                </div>

                <div className="admin-listing-preview-price-box">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Listed price
                  </span>
                  <p className="admin-listing-preview-price">{formatListingPrice(listing)}</p>
                </div>

                <div className="admin-listing-preview-meta-grid">
                  <p>
                    <strong>Status:</strong>{" "}
                    <StatusPill status={listing.status} label={listing.status} />
                  </p>
                  <p>
                    <MapPin aria-hidden="true" size={14} className="inline mr-1 text-primary" />
                    <strong>Meet-up place:</strong> {listing.meeting_place}
                  </p>
                  {sellerName ? (
                    <p>
                      <UserRound aria-hidden="true" size={14} className="inline mr-1 text-primary" />
                      <strong>Seller:</strong> {sellerName}
                      {sellerSchool ? ` (${sellerSchool})` : ""}
                    </p>
                  ) : null}
                  <p>
                    <Calendar aria-hidden="true" size={14} className="inline mr-1 text-primary" />
                    <strong>Posted:</strong>{" "}
                    {new Intl.DateTimeFormat("en-PH", { dateStyle: "medium" }).format(
                      new Date(listing.created_at),
                    )}
                  </p>
                </div>

                <div className="admin-listing-preview-description">
                  <h3>Description</h3>
                  <p>{listing.description}</p>
                </div>
              </div>
            </div>
            <DialogFooter className="border-t border-border pt-3">
              <DialogClose asChild>
                <Button type="button" variant="outline" size="sm" aria-label="Close listing preview">
                  Close
                </Button>
              </DialogClose>
            </DialogFooter>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
