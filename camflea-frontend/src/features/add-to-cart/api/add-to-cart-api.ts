import { invokeFunction } from "@/shared/api/transport";

export function addToCart(listingId: string): Promise<{ ok: true }> {
  return invokeFunction<{ ok: true }>("transactions-cart-add", {
    method: "POST",
    body: { listingId },
  });
}
