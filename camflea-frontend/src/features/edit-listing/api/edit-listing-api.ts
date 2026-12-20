import { discardUploads, uploadListingPhotos } from "@/shared/api/storage";
import { invokeFunction } from "@/shared/api/transport";

export type EditListingPayload = {
  title: string;
  description: string;
  category: string;
  condition: string;
  meetingPlace: string;
  priceType: "single" | "range" | "hidden";
  price?: number | null | undefined;
  priceMin?: number | null | undefined;
  priceMax?: number | null | undefined;
  photos: string[];
};

export async function editListing(
  id: string,
  input: EditListingPayload,
  files: File[],
): Promise<{ ok: true }> {
  const uploads = await uploadListingPhotos(id, files);
  const photos = [...input.photos, ...uploads.map((upload) => upload.path)];
  const media = Object.fromEntries(
    uploads.map(({ path, file }) => [path, { mime: file.type, size: file.size }]),
  );
  try {
    return await invokeFunction<{ ok: true }>("listings-manage", {
      method: "POST",
      body: { ...input, photos, media, id, action: "edit" },
    });
  } catch (error) {
    await discardUploads(uploads.map((upload) => upload.path));
    throw error;
  }
}
