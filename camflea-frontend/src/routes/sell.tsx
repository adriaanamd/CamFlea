import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ListingForm } from "@/features/listings/listing-form";
import {
  attachListingPhotos,
  createListing,
  deleteListing,
} from "@/features/listings/listing-actions";
import type { ListingPhoto } from "@/features/listings/listing-actions";
import { CamFleaPageShell } from "@/components/camflea-page-shell";
import { currentUserId, discardUploads, uploadListingPhotos } from "@/lib/camflea-api";
import type { ListingInput } from "@/lib/validation/listing";

function SellPage() {
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  async function save(input: ListingInput, files: File[]) {
    setSaving(true);
    setError("");
    const userId = await currentUserId();
    if (!userId) {
      window.location.assign("/auth");
      setSaving(false);
      return;
    }
    let listingId = "";
    const uploadedPhotos: ListingPhoto[] = [];
    try {
      const created = await createListing({ data: { ...input, photos: [] } });
      listingId = created.id;
      for (const file of files) {
        if (
          !(["image/jpeg", "image/png", "image/webp"] as const).includes(
            file.type as "image/jpeg" | "image/png" | "image/webp",
          ) ||
          file.size > 5 * 1024 * 1024
        ) {
          throw new Error("Choose JPEG, PNG, or WebP images under 5 MB each.");
        }
      }
      for (const uploaded of await uploadListingPhotos(listingId, files)) {
        uploadedPhotos.push({
          path: uploaded.path,
          mimeType: uploaded.file.type as ListingPhoto["mimeType"],
          byteSize: uploaded.file.size,
        });
      }
      if (uploadedPhotos.length) {
        await attachListingPhotos({ data: { id: listingId, photos: uploadedPhotos } });
      }
      window.location.assign("/browse");
    } catch {
      if (uploadedPhotos.length) {
        await discardUploads(uploadedPhotos.map((photo) => photo.path));
      }
      if (listingId) {
        await deleteListing({ data: { id: listingId } }).catch(() => undefined);
      }
      setError("Could not post your listing. Your details are still here; please try again.");
    } finally {
      setSaving(false);
    }
  }
  return (
    <CamFleaPageShell>
      <ListingForm onSave={save} saving={saving} />
      {error && (
        <p
          role="alert"
          className="mx-auto mt-4 max-w-[1080px] rounded-xl border border-destructive/40 bg-card p-4 font-medium text-destructive"
        >
          {error}
        </p>
      )}
    </CamFleaPageShell>
  );
}

export const Route = createFileRoute("/sell")({
  head: () => ({
    meta: [
      { title: "Post an item · CamFlea" },
      { name: "description", content: "List a campus item for sale on CamFlea." },
      { property: "og:title", content: "Post an item · CamFlea" },
      { property: "og:description", content: "Give your campus finds a new home." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SellPage,
});
