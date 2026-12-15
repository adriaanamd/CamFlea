import { z } from "zod";
import { listingInputSchema } from "@/lib/validation/listing";

export function listingInsertForOwner(ownerId: string, input: z.infer<typeof listingInputSchema>) {
  if (input.priceType === "single" && (input.price === null || input.price === undefined)) {
    throw new Error("Price is required.");
  }
  if (input.priceType === "range") {
    if (input.priceMin === null || input.priceMin === undefined)
      throw new Error("Minimum price is required.");
    if (input.priceMax === null || input.priceMax === undefined)
      throw new Error("Maximum price is required.");
    if (input.priceMin > input.priceMax)
      throw new Error("Minimum price cannot be greater than maximum price.");
  }
  return {
    title: input.title.trim(),
    description: input.description.trim(),
    category: input.category,
    condition: input.condition,
    meeting_place: input.meetingPlace.trim(),
    price_type: input.priceType,
    price: input.priceType === "single" ? (input.price ?? null) : null,
    price_min: input.priceType === "range" ? (input.priceMin ?? null) : null,
    price_max: input.priceType === "range" ? (input.priceMax ?? null) : null,
    photos: input.photos,
    seller_id: ownerId,
  };
}

const listingId = z.string().uuid();
const listingPhotoSchema = z.object({
  path: z.string().trim().min(1).max(500),
  mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]),
  byteSize: z.number().int().positive().max(10 * 1024 * 1024),
});
const listingPhotosSchema = z.object({
  id: listingId,
  photos: z.array(listingPhotoSchema).max(5),
});

export type ListingPhoto = z.infer<typeof listingPhotoSchema>;

export function listingMediaRowsForOwner(listingId: string, photos: ListingPhoto[]) {
  return photos.map((photo, ordering) => ({
    listing_id: listingId,
    storage_path: photo.path,
    ordering,
    mime_type: photo.mimeType,
    byte_size: photo.byteSize,
    upload_status: "ready" as const,
  }));
}

export { listingPhotosSchema };
