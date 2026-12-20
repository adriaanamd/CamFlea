import { invokeFunction } from "@/shared/api/transport";
import type { SellerReview } from "../model/feedback";

export const feedbackApi = {
  sellerReviews: (sellerId: string) =>
    invokeFunction<{ reviews: SellerReview[] }>("feedback", {
      searchParams: { sellerId },
    }),
};
