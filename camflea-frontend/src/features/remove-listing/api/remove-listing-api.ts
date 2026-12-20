import { invokeFunction } from "@/shared/api/transport";

export function removeListing(id: string): Promise<{ ok: true }> {
  return invokeFunction<{ ok: true }>("listings-manage", {
    method: "POST",
    body: { id, action: "remove" },
  });
}
