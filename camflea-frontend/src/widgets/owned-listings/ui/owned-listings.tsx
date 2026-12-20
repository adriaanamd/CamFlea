import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";

import { formatListingRowPrice, type Listing } from "@/entities/listing";
import type { ListingInput } from "@/features/create-listing";
import { editListing } from "@/features/edit-listing";
import { ListingForm } from "@/features/listings/listing-form";
import { removeListing } from "@/features/remove-listing";
import { resolvePhotoUrls } from "@/shared/api/storage";
import { Button } from "@/shared/ui/button";
import { ConfirmAction } from "@/shared/ui/feedback/confirm-action";
import { StatusPill } from "@/shared/ui/feedback/status-pill";

export function OwnedListings({
  listings,
  refresh,
}: {
  listings: Listing[];
  refresh: () => Promise<void>;
}) {
  const [editor, setEditor] = useState<{ item: Listing; urls: string[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const visible = listings.filter((item) => item.status !== "removed");

  async function change(action: () => Promise<unknown>) {
    setBusy(true);
    try {
      await action();
      setEditor(null);
      await refresh();
      toast.success("Listing updated");
    } catch {
      toast.error("Could not update this listing. Check its availability and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (editor) {
    const { item, urls } = editor;
    return (
      <section
        className="owned-listings-editor mt-2 space-y-4 sm:mt-4"
        aria-label="Edit listing"
      >
        <Button disabled={busy} variant="outline" onClick={() => setEditor(null)}>
          Cancel edit
        </Button>
        <ListingForm
          saving={busy}
          initial={{
            title: item.title,
            description: item.description,
            meetingPlace: item.meeting_place,
            priceType: item.price_type as ListingInput["priceType"],
            price: item.price,
            priceMin: item.price_min,
            priceMax: item.price_max,
            category: item.category as ListingInput["category"],
            condition: item.condition as ListingInput["condition"],
            photos: urls,
          }}
          onSave={(input, files) =>
            change(() => {
              const photos = item.photos.filter((_, i) => input.photos.includes(urls[i]!));
              return editListing(item.id, { ...input, photos }, files);
            })
          }
        />
      </section>
    );
  }

  if (!visible.length) return null;
  return (
    <section className="form-section mt-5" aria-label="My listings">
      <div className="owned-listings-header">
        <div>
          <p className="eyebrow">YOUR SHOP</p>
          <h2 className="text-xl font-semibold">My listings</h2>
        </div>
        <span className="section-count">{visible.length}</span>
      </div>
      <ul className="divide-y divide-border">
        {visible.map((item) => (
          <li key={item.id} className="owned-listing-row flex flex-wrap items-center gap-3.5 py-3.5">
            <OwnedListingImage path={item.photos[0]} title={item.title} />
            <div className="min-w-40 flex-1 break-words">
              <Link
                to="/listing/$listingId"
                params={{ listingId: item.id }}
                className="font-semibold hover:text-primary hover:underline"
              >
                {item.title}
              </Link>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                <span>{formatListingRowPrice(item)}</span>
                <span aria-hidden="true">·</span>
                <span className="capitalize">{item.condition}</span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">Meet-up: {item.meeting_place}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill status={item.status} />
              {item.status === "available" && (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      try {
                        const urls = await resolvePhotoUrls(item.photos);
                        if (urls.some((url) => !url))
                          return void toast.error("Could not load listing photos. Please try again.");
                        setEditor({ item, urls: urls as string[] });
                      } finally {
                        setBusy(false);
                      }
                    }}
                  >
                    Edit
                  </Button>
                  <ConfirmAction
                    description={"Remove " + item.title + " from the marketplace?"}
                    confirmLabel="Remove listing"
                    onConfirm={() => change(() => removeListing(item.id))}
                  >
                    <Button variant="outline" size="sm" disabled={busy}>
                      Remove
                    </Button>
                  </ConfirmAction>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function OwnedListingImage({ path, title }: { path: string | undefined; title: string }) {
  const [url, setUrl] = useState<string | null>(path && /^https?:\/\//.test(path) ? path : null);
  useEffect(() => {
    if (!path || /^https?:\/\//.test(path)) return;
    let active = true;
    void resolvePhotoUrls([path]).then(([signed]) => {
      if (active) setUrl(signed ?? null);
    });
    return () => {
      active = false;
    };
  }, [path]);
  return (
    <div className="owned-listing-thumb" aria-hidden={url ? undefined : true}>
      {url ? <img src={url} alt={title} loading="lazy" /> : <span>No photo</span>}
    </div>
  );
}
