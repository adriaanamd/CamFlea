import { invokeFunction } from "@/shared/api/transport";

export type CreateListingInput = {
  id?: string;
  title: string;
  description: string;
  category: string;
  condition: string;
  meetingPlace: string;
  priceType: string;
  price: number | null;
  priceMin: number | null;
  priceMax: number | null;
  photos: string[];
};

export function createListing(input: CreateListingInput): Promise<{ id: string }> {
  return invokeFunction<{ id: string }>("listings-create", { method: "POST", body: input });
}
