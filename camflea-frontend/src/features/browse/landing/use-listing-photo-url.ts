import { resolvePhotoUrls } from "@/shared/api/storage";
import { useEffect, useState } from "react";

export function useListingPhotoUrl(path: string | undefined) {
  const isDirectUrl = Boolean(path && /^https?:\/\//.test(path));
  const [url, setUrl] = useState<string | null>(isDirectUrl && path ? path : null);

  useEffect(() => {
    if (!path) return;
    if (/^https?:\/\//.test(path)) {
      setUrl(path);
      return;
    }
    let active = true;
    void resolvePhotoUrls([path])
      .then(([signed]) => {
        if (active) setUrl(signed ?? null);
      })
      .catch(() => {
        if (active) setUrl(null);
      });
    return () => {
      active = false;
    };
  }, [path]);

  if (!path) return null;
  if (isDirectUrl) return path;
  return url;
}
