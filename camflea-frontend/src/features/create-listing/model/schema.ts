import { z } from "zod";
import { LISTING_CATEGORIES, LISTING_CONDITIONS } from "@/entities/listing";

const nullableNumber = z.number().finite().nonnegative().nullable().optional();

export const listingInputSchema = z
  .object({
    title: z.string().trim().min(1, "Title is required.").max(120),
    description: z.string().trim().min(1, "Description is required.").max(5000),
    category: z.enum(LISTING_CATEGORIES),
    condition: z.enum(LISTING_CONDITIONS),
    meetingPlace: z.string().trim().min(1, "Meeting place is required.").max(160),
    priceType: z.enum(["single", "range", "hidden"]),
    price: nullableNumber,
    priceMin: nullableNumber,
    priceMax: nullableNumber,
    photos: z.array(z.string().trim().min(1)).max(5, "You can add up to five photos."),
  })
  .superRefine((value, context) => {
    if (value.priceType === "single" && value.price === null && value.price === undefined) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["price"],
        message: "Price is required.",
      });
    }

    if (value.priceType === "range") {
      if (value.priceMin === null || value.priceMin === undefined) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["priceMin"],
          message: "Minimum price is required.",
        });
      }
      if (value.priceMax === null || value.priceMax === undefined) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["priceMax"],
          message: "Maximum price is required.",
        });
      }
      if (
        value.priceMin !== null &&
        value.priceMin !== undefined &&
        value.priceMax !== null &&
        value.priceMax !== undefined &&
        value.priceMin > value.priceMax
      ) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["price"],
          message: "Minimum price cannot be greater than maximum price.",
        });
      }
    }
  });

export type ListingInput = z.infer<typeof listingInputSchema>;

const listingId = z.string().uuid();
const listingPhotoSchema = z.object({
  path: z.string().trim().min(1).max(500),
  mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]),
  byteSize: z.number().int().positive().max(10 * 1024 * 1024),
});

export const listingPhotosSchema = z.object({
  id: listingId,
  photos: z.array(listingPhotoSchema).max(5),
});

export type ListingPhoto = z.infer<typeof listingPhotoSchema>;

export function listingInsertForOwner(ownerId: string, input: ListingInput) {
  if (input.priceType === "single" && (input.price === null || input.price === undefined)) {
    throw new Error("Price is required.");
  }
  if (input.priceType === "range") {
    if (input.priceMin === null || input.priceMin === undefined) {
      throw new Error("Minimum price is required.");
    }
    if (input.priceMax === null || input.priceMax === undefined) {
      throw new Error("Maximum price is required.");
    }
    if (input.priceMin > input.priceMax) {
      throw new Error("Minimum price cannot be greater than maximum price.");
    }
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

export function listingMediaRowsForOwner(id: string, photos: ListingPhoto[]) {
  return photos.map((photo, ordering) => ({
    listing_id: id,
    storage_path: photo.path,
    ordering,
    mime_type: photo.mimeType,
    byte_size: photo.byteSize,
    upload_status: "ready" as const,
  }));
}
