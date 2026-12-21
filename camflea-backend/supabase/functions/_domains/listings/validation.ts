import { ApiError } from "../../_shared/http.ts";
import { requireUuid } from "../../_shared/media.ts";
import { type Body, num, optStr, str, strList } from "../../_shared/validation.ts";

export type CreateListingRow = {
  id: string;
  seller_id: string;
  title: string;
  description: string;
  category: string;
  condition: string;
  meeting_place: string;
  price_type: string;
  price: number | null;
  price_min: number | null;
  price_max: number | null;
  photos: string[];
};

export type ManageListingInput = {
  id: string;
  changes: Record<string, unknown> | null;
  media: unknown;
};

/**
 * Validates listing creation input. Preserves existing caps and priceType defaulting
 * (finding S12 documented in docs/backend-architecture-migration.md).
 */
export function buildCreateListingRow(sellerId: string, body: Body): CreateListingRow {
  const priceType = ["single", "range", "hidden"].includes(String(body["priceType"]))
    ? String(body["priceType"])
    : "single";

  return {
    id: optStr(body, "id", 64) ?? crypto.randomUUID(),
    seller_id: sellerId,
    title: str(body, "title", 100),
    description: str(body, "description", 1500),
    category: str(body, "category", 100),
    condition: str(body, "condition", 50),
    meeting_place: str(body, "meetingPlace", 200),
    price_type: priceType,
    price: priceType === "single" ? num(body["price"]) : null,
    price_min: priceType === "range" ? num(body["priceMin"]) : null,
    price_max: priceType === "range" ? num(body["priceMax"]) : null,
    photos: strList(body, "photos", 5),
  };
}

export function buildManageListingChanges(body: Body): ManageListingInput {
  const id = str(body, "id", 64);
  if (body.action !== "remove" && body.action !== "edit") {
    throw new ApiError("Invalid action.");
  }
  const changes = body.action === "remove" ? null : {
    title: str(body, "title", 120),
    description: str(body, "description", 5000),
    meetingPlace: str(body, "meetingPlace", 160),
    category: str(body, "category", 100),
    condition: str(body, "condition", 50),
    photos: strList(body, "photos", 5),
    priceType: str(body, "priceType", 10),
    price: body.priceType === "single" ? num(body.price) : null,
    priceMin: body.priceType === "range" ? num(body.priceMin) : null,
    priceMax: body.priceType === "range" ? num(body.priceMax) : null,
  };
  if (
    changes && !(
      changes.priceType === "hidden" ||
      (changes.priceType === "single" && changes.price !== null) ||
      (changes.priceType === "range" && changes.priceMin !== null &&
        changes.priceMax !== null && changes.priceMin <= changes.priceMax)
    )
  ) {
    throw new ApiError("Invalid price.");
  }
  return { id, changes, media: body.media ?? {} };
}

export function requireListingUuid(value: string): string {
  return requireUuid(value, "listing id");
}
