import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

import {
  authClient,
  camfleaApi,
  resolvePhotoUrls,
  subscribeToTables,
  type Bootstrap,
} from "@/lib/camflea-api";

type MarketplaceDataContextValue = {
  data: Bootstrap | null;
  ensureLoaded: () => Promise<Bootstrap | null>;
  refresh: () => Promise<Bootstrap | null>;
};

const MarketplaceDataContext = createContext<MarketplaceDataContextValue | null>(null);

async function loadMarketplaceData(): Promise<Bootstrap> {
  const data = await camfleaApi.bootstrap();
  const profileEntries = Object.entries(data.profiles);
  const photos = [
    data.profile?.profile_image ?? "",
    ...profileEntries.map(([, profile]) => profile.profile_image ?? ""),
  ];
  const resolvedPhotos = await resolvePhotoUrls(photos);
  const profileImage = data.profile?.profile_image;

  return {
    ...data,
    profile:
      data.profile && profileImage
        ? { ...data.profile, profile_image: resolvedPhotos[0] ?? null }
        : data.profile,
    profiles: Object.fromEntries(
      profileEntries.map(([id, profile], index) => [
        id,
        {
          ...profile,
          profile_image: profile.profile_image ? (resolvedPhotos[index + 1] ?? null) : null,
        },
      ]),
    ),
  };
}

export function MarketplaceDataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Bootstrap | null>(null);
  const dataRef = useRef<Bootstrap | null>(null);
  const requestRef = useRef<Promise<Bootstrap | null> | null>(null);

  const load = useCallback(async (force: boolean) => {
    if (!force && dataRef.current) return dataRef.current;
    if (requestRef.current) return requestRef.current;

    const request = loadMarketplaceData()
      .then((nextData) => {
        dataRef.current = nextData;
        setData(nextData);
        return nextData;
      })
      .catch((error: unknown) => {
        console.error("Unable to load marketplace data", error);
        return null;
      })
      .finally(() => {
        requestRef.current = null;
      });

    requestRef.current = request;
    return request;
  }, []);

  const ensureLoaded = useCallback(() => load(false), [load]);
  const refresh = useCallback(() => load(true), [load]);

  useEffect(() => {
    return authClient.onChange((event) => {
      if (event === "SIGNED_OUT") {
        dataRef.current = null;
        setData(null);
        return;
      }
      if (event === "SIGNED_IN" || event === "USER_UPDATED") void refresh();
    });
  }, [refresh]);

  useEffect(() => {
    if (!data?.userId) return;
    return subscribeToTables(
      `camflea-${data.userId}`,
      ["marketplace_transactions", "marketplace_messages", "marketplace_notifications"],
      () => void refresh(),
    );
  }, [data?.userId, refresh]);

  return (
    <MarketplaceDataContext.Provider value={{ data, ensureLoaded, refresh }}>
      {children}
    </MarketplaceDataContext.Provider>
  );
}

export function useMarketplaceData() {
  const context = useContext(MarketplaceDataContext);
  if (!context) {
    throw new Error("useMarketplaceData must be used inside MarketplaceDataProvider");
  }
  return context;
}
