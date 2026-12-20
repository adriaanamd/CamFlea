import { invokeFunction } from "@/shared/api/transport";

export function setListingWatch(
  listingId: string,
  action: "subscribe" | "unsubscribe",
): Promise<{ ok: true; watching: boolean }> {
  return invokeFunction<{ ok: true; watching: boolean }>("listing-watch", {
    method: "POST",
    body: { listingId, action },
  });
}
