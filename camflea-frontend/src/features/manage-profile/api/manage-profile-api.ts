import { invokeFunction } from "@/shared/api/transport";

export function updateOwnProfile(body: FormData): Promise<{ ok: true }> {
  return invokeFunction<{ ok: true }>("profiles-update", { method: "POST", body });
}
