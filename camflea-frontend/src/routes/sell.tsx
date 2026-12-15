import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ListingForm } from "@/features/listings/listing-form";
import { CamFleaPageShell } from "@/components/camflea-page-shell";
import { camfleaApi, currentUserId } from "@/lib/camflea-api";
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
    try {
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
      const created = await camfleaApi.createListing({
        ...input,
        price: input.price ?? null,
        priceMin: input.priceMin ?? null,
        priceMax: input.priceMax ?? null,
        photos: [],
      });
      listingId = created.id;
      if (files.length) await camfleaApi.editListing(created.id, input, files);
      window.location.assign("/browse");
    } catch {
      if (listingId) await camfleaApi.removeListing(listingId).catch(() => undefined);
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
