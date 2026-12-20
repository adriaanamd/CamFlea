import { supabase } from "@/integrations/supabase/client";
import { LISTING_STORAGE_BUCKET, SIGNED_URL_BATCH_SIZE } from "@/shared/config/storage";
import { invokeFunction } from "./transport";

export type UploadedPhoto = { path: string; file: File };

export function signedUrls(paths: string[]): Promise<Record<string, string>> {
  return paths.length
    ? invokeFunction<Record<string, string>>("storage-signed-urls", {
        method: "POST",
        body: { paths },
      })
    : Promise.resolve({});
}

/** Resolves listing/profile photo references (storage paths or absolute URLs) to displayable URLs. */
export async function resolvePhotoUrls(
  photos: string[],
  signer: (paths: string[]) => Promise<Record<string, string>> = signedUrls,
): Promise<(string | null)[]> {
  const storagePaths = photos.filter((photo) => photo && !/^https?:\/\//i.test(photo));
  const batches: Promise<Record<string, string>>[] = [];
  for (let i = 0; i < storagePaths.length; i += SIGNED_URL_BATCH_SIZE) {
    const paths = storagePaths.slice(i, i + SIGNED_URL_BATCH_SIZE);
    batches.push(signer(paths).catch(() => ({})));
  }
  const signed: Record<string, string> = Object.assign({}, ...(await Promise.all(batches)));
  return photos.map((photo) => (/^https?:\/\//i.test(photo) ? photo : (signed[photo] ?? null)));
}

/** Uploads files through short-lived signed upload URLs issued by `storage-upload-urls`. */
export async function uploadListingPhotos(
  listingId: string,
  files: File[],
): Promise<UploadedPhoto[]> {
  if (!files.length) return [];
  const { uploads } = await invokeFunction<{ uploads: { path: string; token: string }[] }>(
    "storage-upload-urls",
    {
      method: "POST",
      body: { listingId, fileNames: files.map((file) => file.name) },
    },
  );
  const done: UploadedPhoto[] = [];
  try {
    for (const [index, file] of files.entries()) {
      const upload = uploads[index]!;
      const { error } = await supabase.storage
        .from(LISTING_STORAGE_BUCKET)
        .uploadToSignedUrl(upload.path, upload.token, file, { contentType: file.type });
      if (error) throw error;
      done.push({ path: upload.path, file });
    }
  } catch (error) {
    await discardUploads(uploads.map((upload) => upload.path));
    throw error;
  }
  return done;
}

export async function discardUploads(paths: string[]): Promise<void> {
  if (paths.length) {
    await invokeFunction("storage-remove-uploads", {
      method: "POST",
      body: { paths },
    }).catch(() => undefined);
  }
}
