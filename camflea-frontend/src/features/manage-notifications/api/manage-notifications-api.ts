import { invokeFunction } from "@/shared/api/transport";

export function markNotificationRead(id: string): Promise<{ ok: true }> {
  return invokeFunction<{ ok: true }>("notifications-read", {
    method: "POST",
    body: { id },
  });
}

export function markAllNotificationsRead(): Promise<{ ok: true }> {
  return invokeFunction<{ ok: true }>("notifications-read", {
    method: "POST",
    body: { all: true },
  });
}
