import { useState } from "react";
import { toast } from "sonner";
import { ConfirmAction } from "@/components/confirm-action";
import { Button } from "@/components/ui/button";
import { camfleaApi, resolvePhotoUrls, type Listing } from "@/lib/camflea-api";
import type { ListingInput } from "@/lib/validation/listing";
import { ListingForm } from "./listing-form";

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
      <section className="content-view">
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
              return camfleaApi.editListing(item.id, { ...input, photos }, files);
            })
          }
        />
      </section>
    );
  }

  if (!visible.length) return null;
  return (
    <section className="content-view" aria-label="My listings">
      <h2 className="text-xl font-semibold">My listings</h2>
      <ul className="divide-y">
        {visible.map((item) => (
          <li key={item.id} className="flex flex-wrap items-center gap-3 py-3">
            <div className="flex-1 min-w-40 break-words">
              <strong>{item.title}</strong>
              <p className="capitalize">{item.status}</p>
            </div>
            {item.status === "available" && (
              <>
                <Button
                  variant="outline"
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
                  onConfirm={() => change(() => camfleaApi.removeListing(item.id))}
                >
                  <Button variant="outline" disabled={busy}>
                    Remove
                  </Button>
                </ConfirmAction>
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
