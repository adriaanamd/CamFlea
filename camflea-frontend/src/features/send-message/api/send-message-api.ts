import { invokeFunction } from "@/shared/api/transport";

export function markThreadRead(senderId: string): Promise<number> {
  return invokeFunction<number>("messages-mark-read", {
    method: "POST",
    body: { senderId },
  });
}

export function sendMessage(
  recipientId: string,
  body: string,
  listingId?: string,
  photos: File[] | File = [],
): Promise<{ ok: true }> {
  const files = photos instanceof File ? [photos] : photos;
  const fields = { recipientId, body, ...(listingId ? { listingId } : {}) };
  if (!files.length) {
    return invokeFunction<{ ok: true }>("messages-send", { method: "POST", body: fields });
  }
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) form.set(key, value);
  files.forEach((photo) => form.append("photos", photo, photo.name));
  return invokeFunction<{ ok: true }>("messages-send", { method: "POST", body: form });
}
