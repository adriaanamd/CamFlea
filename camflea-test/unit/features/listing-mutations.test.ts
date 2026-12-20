import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  invoke: vi.fn(),
  uploadListingPhotos: vi.fn(),
  discardUploads: vi.fn(),
}));

vi.mock("@/shared/api/transport", () => ({ invokeFunction: mocks.invoke }));
vi.mock("@/shared/api/storage", () => ({
  uploadListingPhotos: mocks.uploadListingPhotos,
  discardUploads: mocks.discardUploads,
}));

import { createListing, listingInputSchema, listingInsertForOwner } from "@/features/create-listing";
import { editListing } from "@/features/edit-listing";

const baseInput = {
  title: "Calculus Textbook",
  description: "Clean pages",
  category: "Books & School Supplies" as const,
  condition: "Like new" as const,
  meetingPlace: "Main Library",
  priceType: "single" as const,
  price: 300,
  priceMin: null,
  priceMax: null,
  photos: ["existing.jpg"],
};

describe("features/create-listing & features/edit-listing", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("validates and invokes listings-create", async () => {
    expect(listingInputSchema.safeParse(baseInput).success).toBe(true);
    const row = listingInsertForOwner("seller-1", baseInput);
    expect(row.seller_id).toBe("seller-1");
    mocks.invoke.mockResolvedValueOnce({ id: "l-1" });
    await createListing(baseInput);
    expect(mocks.invoke).toHaveBeenCalledWith("listings-create", {
      method: "POST",
      body: baseInput,
    });
  });

  it("uploads photos and rolls back on editListing failure", async () => {
    const file = new File(["img"], "new.png", { type: "image/png" });
    mocks.uploadListingPhotos.mockResolvedValueOnce([{ path: "u/new.png", file }]);
    mocks.invoke.mockRejectedValueOnce(new Error("save failed"));

    await expect(editListing("l-1", baseInput, [file])).rejects.toThrow("save failed");
    expect(mocks.discardUploads).toHaveBeenCalledWith(["u/new.png"]);
  });
});
