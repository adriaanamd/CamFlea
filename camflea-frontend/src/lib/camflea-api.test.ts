import { expect, it, vi } from "vitest";
import { camfleaApi, resolvePhotoUrls } from "./camflea-api";

vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));

it("resolves inventory thumbnails in batches of up to 50 without changing their order", async () => {
  const paths = Array.from({ length: 101 }, (_, i) => `item-${i}.jpg`);
  const sign = vi.spyOn(camfleaApi, "signedUrls").mockImplementation(async (batch) =>
    Object.fromEntries(batch.map((path) => [path, `signed/${path}`])),
  );
  try {
    const urls = await resolvePhotoUrls(paths);
    expect(sign.mock.calls.map(([batch]) => batch.length)).toEqual([50, 50, 1]);
    expect(urls).toEqual(paths.map((path) => `signed/${path}`));
  } finally {
    sign.mockRestore();
  }
});
